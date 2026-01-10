import { useState, useEffect } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Settings as SettingsIcon, Target, Utensils, Save, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Settings() {
  const { config, loading, updateConfig } = useUserConfiguration();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState<'CUT' | 'GANHO'>('CUT');
  const [proteinPerKg, setProteinPerKg] = useState('');
  const [carbsPerKg, setCarbsPerKg] = useState('');
  const [fatPerKg, setFatPerKg] = useState('');

  useEffect(() => {
    if (config) {
      setWeight(config.current_weight.toString());
      setGoal(config.goal);
      setProteinPerKg(config.protein_per_kg.toString());
      setCarbsPerKg(config.carbs_per_kg.toString());
      setFatPerKg(config.fat_per_kg.toString());
    }
  }, [config]);

  const handleSave = async () => {
    setSaving(true);
    await updateConfig({
      current_weight: parseFloat(weight) || 70,
      goal,
      protein_per_kg: parseFloat(proteinPerKg) || 2.0,
      carbs_per_kg: parseFloat(carbsPerKg) || 3.0,
      fat_per_kg: parseFloat(fatPerKg) || 0.8,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="container py-6 space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </main>
      </div>
    );
  }

  const dailyCalories = config ? 
    (parseFloat(weight) * parseFloat(proteinPerKg) * 4) +
    (parseFloat(weight) * parseFloat(carbsPerKg) * 4) +
    (parseFloat(weight) * parseFloat(fatPerKg) * 9) : 0;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-white" />
          </div>
          <h1 className="font-display text-4xl">Configurações</h1>
        </div>

        {/* Goal & Weight */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Target className="w-5 h-5 text-primary" />
              Objetivo e Peso
            </CardTitle>
            <CardDescription>Configure seu objetivo atual e peso para calcular as metas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Goal Toggle */}
            <div className="space-y-3">
              <Label>Objetivo</Label>
              <div className="flex gap-4">
                <button
                  onClick={() => setGoal('CUT')}
                  className={cn(
                    'flex-1 p-4 rounded-xl border-2 transition-all',
                    goal === 'CUT' 
                      ? 'border-primary bg-primary/10' 
                      : 'border-muted hover:border-primary/50'
                  )}
                >
                  <div className="font-display text-xl mb-1">CUT</div>
                  <p className="text-sm text-muted-foreground">Perda de gordura</p>
                </button>
                <button
                  onClick={() => setGoal('GANHO')}
                  className={cn(
                    'flex-1 p-4 rounded-xl border-2 transition-all',
                    goal === 'GANHO' 
                      ? 'border-accent bg-accent/10' 
                      : 'border-muted hover:border-accent/50'
                  )}
                >
                  <div className="font-display text-xl mb-1">GANHO</div>
                  <p className="text-sm text-muted-foreground">Ganho de massa</p>
                </button>
              </div>
            </div>

            {/* Weight */}
            <div className="space-y-2">
              <Label htmlFor="weight">Peso Atual (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="max-w-xs"
              />
            </div>
          </CardContent>
        </Card>

        {/* Macros per kg */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Utensils className="w-5 h-5 text-secondary" />
              Metas por Kg de Peso
            </CardTitle>
            <CardDescription>
              Configure quantos gramas de cada macro por kg de peso corporal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="protein" className="text-protein">Proteína (g/kg)</Label>
                <Input
                  id="protein"
                  type="number"
                  step="0.1"
                  value={proteinPerKg}
                  onChange={(e) => setProteinPerKg(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Diário: {((parseFloat(weight) || 0) * (parseFloat(proteinPerKg) || 0)).toFixed(0)}g
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="carbs" className="text-carbs">Carboidratos (g/kg)</Label>
                <Input
                  id="carbs"
                  type="number"
                  step="0.1"
                  value={carbsPerKg}
                  onChange={(e) => setCarbsPerKg(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Diário: {((parseFloat(weight) || 0) * (parseFloat(carbsPerKg) || 0)).toFixed(0)}g
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="fat" className="text-fat">Gorduras (g/kg)</Label>
                <Input
                  id="fat"
                  type="number"
                  step="0.1"
                  value={fatPerKg}
                  onChange={(e) => setFatPerKg(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Diário: {((parseFloat(weight) || 0) * (parseFloat(fatPerKg) || 0)).toFixed(0)}g
                </p>
              </div>
            </div>

            <div className="mt-6 p-4 rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground">
                Total de calorias diárias estimadas: 
                <span className="font-display text-2xl text-foreground ml-2">
                  {dailyCalories.toFixed(0)} kcal
                </span>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button 
            onClick={handleSave} 
            disabled={saving}
            className={cn(
              'min-w-[140px]',
              saved ? 'bg-success hover:bg-success' : 'gradient-primary'
            )}
          >
            {saved ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Salvo!
              </>
            ) : saving ? (
              'Salvando...'
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Salvar
              </>
            )}
          </Button>
        </div>
      </main>
    </div>
  );
}
