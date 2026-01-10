import { useState, useEffect } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Plus, Scale, Percent, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface BodyEvolution {
  id: string;
  date: string;
  weight: number;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  notes: string | null;
}

export default function Evolution() {
  const { user } = useAuth();
  const [records, setRecords] = useState<BodyEvolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Form states
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [muscleMass, setMuscleMass] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) fetchRecords();
  }, [user]);

  const fetchRecords = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('body_evolution')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: true });

    if (!error && data) {
      setRecords(data as BodyEvolution[]);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    const { error } = await supabase
      .from('body_evolution')
      .upsert({
        user_id: user.id,
        date,
        weight: parseFloat(weight),
        body_fat_percentage: bodyFat ? parseFloat(bodyFat) : null,
        muscle_mass: muscleMass ? parseFloat(muscleMass) : null,
        notes: notes || null,
      }, { onConflict: 'user_id,date' });

    if (!error) {
      await fetchRecords();
      setDialogOpen(false);
      setWeight('');
      setBodyFat('');
      setMuscleMass('');
      setNotes('');
    }
    setSaving(false);
  };

  const chartData = records.map(r => ({
    date: format(new Date(r.date), 'dd/MM', { locale: ptBR }),
    Peso: r.weight,
    'Gordura (%)': r.body_fat_percentage,
    'Massa Magra': r.muscle_mass,
  }));

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="container py-6 space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-80" />
        </main>
      </div>
    );
  }

  const latestRecord = records[records.length - 1];
  const previousRecord = records[records.length - 2];

  const weightChange = latestRecord && previousRecord 
    ? latestRecord.weight - previousRecord.weight 
    : null;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-power flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-display text-4xl">Evolução Corporal</h1>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary glow-primary">
                <Plus className="w-4 h-4 mr-2" />
                Novo Registro
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Registrar Medidas</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="evo-date">Data</Label>
                  <Input
                    id="evo-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="evo-weight">Peso (kg) *</Label>
                    <Input
                      id="evo-weight"
                      type="number"
                      step="0.1"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="evo-fat">Gordura (%)</Label>
                    <Input
                      id="evo-fat"
                      type="number"
                      step="0.1"
                      value={bodyFat}
                      onChange={(e) => setBodyFat(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="evo-muscle">Massa Magra (kg)</Label>
                  <Input
                    id="evo-muscle"
                    type="number"
                    step="0.1"
                    value={muscleMass}
                    onChange={(e) => setMuscleMass(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="evo-notes">Observações</Label>
                  <Input
                    id="evo-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: pós-refeição, jejum, etc."
                  />
                </div>
                <Button type="submit" className="w-full gradient-primary" disabled={saving}>
                  {saving ? 'Salvando...' : 'Salvar'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        {latestRecord && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Scale className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Peso Atual</p>
                    <p className="font-display text-3xl">{latestRecord.weight} kg</p>
                    {weightChange !== null && (
                      <p className={`text-sm ${weightChange >= 0 ? 'text-warning' : 'text-success'}`}>
                        {weightChange >= 0 ? '+' : ''}{weightChange.toFixed(1)} kg
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {latestRecord.body_fat_percentage && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Percent className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Gordura Corporal</p>
                      <p className="font-display text-3xl">{latestRecord.body_fat_percentage}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {latestRecord.muscle_mass && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                      <Activity className="w-6 h-6 text-secondary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Massa Magra</p>
                      <p className="font-display text-3xl">{latestRecord.muscle_mass} kg</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Chart */}
        {records.length > 1 ? (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl">Gráfico de Evolução</CardTitle>
              <CardDescription>Acompanhe sua evolução ao longo do tempo</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="Peso" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="Gordura (%)" 
                      stroke="hsl(var(--accent))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--accent))' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="Massa Magra" 
                      stroke="hsl(var(--secondary))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--secondary))' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-display text-xl mb-2">Nenhum dado ainda</h3>
              <p className="text-muted-foreground mb-4">
                Adicione pelo menos 2 registros para visualizar o gráfico de evolução
              </p>
            </CardContent>
          </Card>
        )}

        {/* History Table */}
        {records.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl">Histórico</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Data</th>
                      <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Peso</th>
                      <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Gordura</th>
                      <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Massa Magra</th>
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Notas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...records].reverse().map((record) => (
                      <tr key={record.id} className="border-b last:border-0">
                        <td className="py-3 px-2 font-medium">
                          {format(new Date(record.date), "dd/MM/yyyy", { locale: ptBR })}
                        </td>
                        <td className="text-right py-3 px-2">{record.weight} kg</td>
                        <td className="text-right py-3 px-2">
                          {record.body_fat_percentage ? `${record.body_fat_percentage}%` : '-'}
                        </td>
                        <td className="text-right py-3 px-2">
                          {record.muscle_mass ? `${record.muscle_mass} kg` : '-'}
                        </td>
                        <td className="py-3 px-2 text-muted-foreground text-sm">
                          {record.notes || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
