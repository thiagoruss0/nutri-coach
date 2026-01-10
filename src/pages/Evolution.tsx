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
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Plus, Scale, Percent, Activity, Upload, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { BodyReportUpload } from '@/components/BodyReportUpload';
import { ExtractedDataReview } from '@/components/ExtractedDataReview';
import { EvolutionComparison } from '@/components/EvolutionComparison';
import { GoalsPanel } from '@/components/GoalsPanel';
import { TDEECalculator } from '@/components/TDEECalculator';
import { WeightTrendChart } from '@/components/WeightTrendChart';
import { toast } from 'sonner';

interface BodyEvolution {
  id: string;
  date: string;
  weight: number;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  notes: string | null;
  report_source: string | null;
  inbody_score: number | null;
  skeletal_muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  report_file_path: string | null;
}

interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

export default function Evolution() {
  const { user } = useAuth();
  const [records, setRecords] = useState<BodyEvolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<'select' | 'manual' | 'upload' | 'review'>('select');
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);

  // Form states for manual entry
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

  const handleManualSubmit = async (e: React.FormEvent) => {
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
      closeDialog();
      toast.success('Registro salvo com sucesso!');
    } else {
      toast.error('Erro ao salvar registro');
    }
    setSaving(false);
  };

  const handleExtractedDataConfirm = async (data: ExtractedData) => {
    if (!user) return;

    setSaving(true);
    const { error } = await supabase
      .from('body_evolution')
      .upsert({
        user_id: user.id,
        date: data.date || format(new Date(), 'yyyy-MM-dd'),
        weight: data.weight,
        body_fat_percentage: data.body_fat_percentage,
        muscle_mass: data.muscle_mass,
        skeletal_muscle_mass: data.skeletal_muscle_mass,
        body_water: data.body_water,
        protein_mass: data.protein_mass,
        mineral_mass: data.mineral_mass,
        bmi: data.bmi,
        bmr: data.bmr,
        visceral_fat_level: data.visceral_fat_level,
        inbody_score: data.inbody_score,
        report_source: data.report_source,
        report_file_path: uploadedFilePath,
      }, { onConflict: 'user_id,date' });

    if (!error) {
      await fetchRecords();
      closeDialog();
      toast.success('Dados do relatório salvos com sucesso!');
    } else {
      toast.error('Erro ao salvar dados');
    }
    setSaving(false);
  };

  const handleDataExtracted = (data: ExtractedData, filePath: string) => {
    setExtractedData(data);
    setUploadedFilePath(filePath);
    setMode('review');
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setMode('select');
    setExtractedData(null);
    setUploadedFilePath(null);
    setWeight('');
    setBodyFat('');
    setMuscleMass('');
    setNotes('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const chartData = records.map(r => ({
    date: format(new Date(r.date), 'dd/MM', { locale: ptBR }),
    Peso: r.weight,
    'Gordura (%)': r.body_fat_percentage,
    'Massa Magra': r.muscle_mass || r.skeletal_muscle_mass,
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

          <Dialog open={dialogOpen} onOpenChange={(open) => {
            if (!open) closeDialog();
            else setDialogOpen(true);
          }}>
            <DialogTrigger asChild>
              <Button className="gradient-primary glow-primary">
                <Plus className="w-4 h-4 mr-2" />
                Novo Registro
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg sm:max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">
                  {mode === 'select' && 'Adicionar Registro'}
                  {mode === 'manual' && 'Entrada Manual'}
                  {mode === 'upload' && 'Upload de Relatório'}
                  {mode === 'review' && 'Revisar Dados'}
                </DialogTitle>
              </DialogHeader>

              {mode === 'select' && (
                <div className="space-y-4 mt-4">
                  <p className="text-sm text-muted-foreground">
                    Como você deseja adicionar os dados?
                  </p>
                  
                  <Button
                    variant="outline"
                    className="w-full h-auto min-h-[80px] py-4 flex items-center gap-4 text-left"
                    onClick={() => setMode('upload')}
                  >
                    <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                      <Upload className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">Upload de Relatório</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        Envie foto ou PDF do InBody/Fitdays. A IA extrai os dados automaticamente.
                      </p>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full h-auto min-h-[80px] py-4 flex items-center gap-4 text-left"
                    onClick={() => setMode('manual')}
                  >
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">Entrada Manual</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        Digite os valores manualmente.
                      </p>
                    </div>
                  </Button>
                </div>
              )}

              {mode === 'manual' && (
                <form onSubmit={handleManualSubmit} className="space-y-4 mt-4">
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
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => setMode('select')} className="flex-1">
                      Voltar
                    </Button>
                    <Button type="submit" className="flex-1 gradient-primary" disabled={saving}>
                      {saving ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </div>
                </form>
              )}

              {mode === 'upload' && (
                <BodyReportUpload
                  onDataExtracted={handleDataExtracted}
                  onCancel={() => setMode('select')}
                />
              )}

              {mode === 'review' && extractedData && (
                <ExtractedDataReview
                  data={extractedData}
                  onConfirm={handleExtractedDataConfirm}
                  onCancel={() => setMode('upload')}
                  saving={saving}
                />
              )}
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

            {(latestRecord.muscle_mass || latestRecord.skeletal_muscle_mass) && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                      <Activity className="w-6 h-6 text-secondary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Massa Muscular</p>
                      <p className="font-display text-3xl">
                        {latestRecord.skeletal_muscle_mass || latestRecord.muscle_mass} kg
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Goals Panel */}
        <GoalsPanel 
          currentWeight={latestRecord?.weight || null}
          currentBodyFat={latestRecord?.body_fat_percentage || null}
        />

        {/* InBody Score Card */}
        {latestRecord?.inbody_score && (
          <Card className="border-primary/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center">
                    <span className="font-display text-2xl text-white">{latestRecord.inbody_score}</span>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Pontuação {latestRecord.report_source || 'InBody'}</p>
                    <p className="font-display text-xl">
                      {latestRecord.inbody_score >= 80 ? 'Excelente!' : 
                       latestRecord.inbody_score >= 70 ? 'Bom' : 
                       latestRecord.inbody_score >= 60 ? 'Regular' : 'Precisa melhorar'}
                    </p>
                  </div>
                </div>
                {latestRecord.report_source && (
                  <Badge variant="outline">{latestRecord.report_source}</Badge>
                )}
              </div>

              {/* Additional metrics from InBody/Fitdays */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                {latestRecord.body_water && (
                  <div>
                    <p className="text-xs text-muted-foreground">Água Corporal</p>
                    <p className="font-medium">{latestRecord.body_water} L</p>
                  </div>
                )}
                {latestRecord.bmr && (
                  <div>
                    <p className="text-xs text-muted-foreground">Taxa Metabólica</p>
                    <p className="font-medium">{latestRecord.bmr} kcal</p>
                  </div>
                )}
                {latestRecord.bmi && (
                  <div>
                    <p className="text-xs text-muted-foreground">IMC</p>
                    <p className="font-medium">{latestRecord.bmi}</p>
                  </div>
                )}
                {latestRecord.visceral_fat_level && (
                  <div>
                    <p className="text-xs text-muted-foreground">Gordura Visceral</p>
                    <p className="font-medium">Nível {latestRecord.visceral_fat_level}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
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

        {/* Weight Trend Analysis */}
        <WeightTrendChart records={records.map(r => ({ date: r.date, weight: r.weight }))} />

        {/* Evolution Comparison */}
        <EvolutionComparison records={records} />

        {/* TDEE Calculator */}
        <TDEECalculator 
          bmrFromBioimpedance={latestRecord?.bmr}
          currentWeight={latestRecord?.weight}
          bodyFatPercentage={latestRecord?.body_fat_percentage}
          skeletalMuscleMass={latestRecord?.skeletal_muscle_mass}
        />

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
                      <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Fonte</th>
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
                          {record.skeletal_muscle_mass || record.muscle_mass 
                            ? `${record.skeletal_muscle_mass || record.muscle_mass} kg` 
                            : '-'}
                        </td>
                        <td className="text-center py-3 px-2">
                          {record.report_source ? (
                            <Badge variant="secondary" className="text-xs">
                              {record.report_source}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">Manual</span>
                          )}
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
