import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Calculator, Flame, Activity, Info, TrendingDown, TrendingUp, Minus, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { toast } from 'sonner';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
type Gender = 'male' | 'female';

interface ActivityOption {
  value: ActivityLevel;
  label: string;
  description: string;
  multiplier: number;
}

export const ACTIVITY_LEVELS: ActivityOption[] = [
  { value: 'sedentary', label: 'Sedentário', description: 'Pouco ou nenhum exercício, trabalho de escritório', multiplier: 1.2 },
  { value: 'light', label: 'Levemente Ativo', description: '1-3 dias/semana de exercício leve', multiplier: 1.375 },
  { value: 'moderate', label: 'Moderadamente Ativo', description: '3-5 dias/semana de exercício moderado', multiplier: 1.55 },
  { value: 'active', label: 'Muito Ativo', description: '6-7 dias/semana de exercício intenso', multiplier: 1.725 },
  { value: 'very_active', label: 'Extremamente Ativo', description: 'Atleta, exercício 2x/dia ou trabalho físico pesado', multiplier: 1.9 },
];

interface TDEECalculatorProps {
  bmrFromBioimpedance?: number | null;
  currentWeight?: number | null;
  bodyFatPercentage?: number | null;
  skeletalMuscleMass?: number | null;
}

export function TDEECalculator({ 
  bmrFromBioimpedance, 
  currentWeight,
  bodyFatPercentage,
  skeletalMuscleMass 
}: TDEECalculatorProps) {
  const { config, dailyTargets, saveTDEE } = useUserConfiguration();
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    (config?.activity_level as ActivityLevel) || 'moderate'
  );
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('30');
  const [height, setHeight] = useState('175');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Calculate BMR using different formulas
  const bmrCalculations = useMemo(() => {
    const weight = currentWeight || config?.current_weight || 70;
    const heightCm = parseFloat(height) || 175;
    const ageYears = parseFloat(age) || 30;

    // 1. From bioimpedance (most accurate if available)
    const bmrBioimpedance = bmrFromBioimpedance || null;

    // 2. Katch-McArdle (uses lean body mass - best for people who know body fat %)
    let bmrKatchMcArdle: number | null = null;
    if (bodyFatPercentage !== null && bodyFatPercentage !== undefined) {
      const leanMass = weight * (1 - bodyFatPercentage / 100);
      bmrKatchMcArdle = 370 + (21.6 * leanMass);
    } else if (skeletalMuscleMass) {
      // Estimate lean mass from skeletal muscle mass (skeletal muscle is ~40-50% of lean mass)
      const estimatedLeanMass = skeletalMuscleMass / 0.45;
      bmrKatchMcArdle = 370 + (21.6 * estimatedLeanMass);
    }

    // 3. Mifflin-St Jeor (most accurate for general population)
    const bmrMifflin = gender === 'male'
      ? (10 * weight) + (6.25 * heightCm) - (5 * ageYears) + 5
      : (10 * weight) + (6.25 * heightCm) - (5 * ageYears) - 161;

    // 4. Harris-Benedict (classic formula)
    const bmrHarrisBenedict = gender === 'male'
      ? 88.362 + (13.397 * weight) + (4.799 * heightCm) - (5.677 * ageYears)
      : 447.593 + (9.247 * weight) + (3.098 * heightCm) - (4.330 * ageYears);

    return {
      bioimpedance: bmrBioimpedance,
      katchMcArdle: bmrKatchMcArdle,
      mifflinStJeor: bmrMifflin,
      harrisBenedict: bmrHarrisBenedict,
    };
  }, [bmrFromBioimpedance, currentWeight, bodyFatPercentage, skeletalMuscleMass, gender, age, height, config]);

  // Use the best available BMR
  const selectedBMR = useMemo(() => {
    if (bmrCalculations.bioimpedance) return { value: bmrCalculations.bioimpedance, source: 'Bioimpedância' };
    if (bmrCalculations.katchMcArdle) return { value: bmrCalculations.katchMcArdle, source: 'Katch-McArdle' };
    return { value: bmrCalculations.mifflinStJeor, source: 'Mifflin-St Jeor' };
  }, [bmrCalculations]);

  // Calculate TDEE
  const activityMultiplier = ACTIVITY_LEVELS.find(a => a.value === activityLevel)?.multiplier || 1.55;
  const tdee = selectedBMR.value * activityMultiplier;

  // Compare with current targets
  const targetComparison = dailyTargets && tdee > 0 ? {
    difference: dailyTargets.calories - tdee,
    percentage: ((dailyTargets.calories - tdee) / tdee) * 100,
  } : null;

  // Suggested targets based on phase
  const suggestedTargets = useMemo(() => {
    if (!config) return null;
    
    const phase = config.goal;
    let multiplier = 1;
    let description = '';
    
    switch (phase) {
      case 'CUT':
        multiplier = 0.80; // 20% deficit
        description = 'Déficit de 20% para perda de gordura';
        break;
      case 'MANTER':
        multiplier = 1.00;
        description = 'Manutenção calórica';
        break;
      case 'GANHO':
        multiplier = 1.10; // 10% surplus
        description = 'Superávit de 10% para ganho de massa';
        break;
    }
    
    return {
      calories: tdee * multiplier,
      description,
      phase,
    };
  }, [tdee, config]);

  const handleApplySuggestion = async () => {
    if (!suggestedTargets) return;
    
    setSaving(true);
    try {
      await saveTDEE(tdee, activityLevel, selectedBMR.source);
      setSaved(true);
      toast.success('TDEE aplicado com sucesso!', {
        description: `Meta de ${suggestedTargets.calories.toFixed(0)} kcal/dia configurada.`,
      });
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      toast.error('Erro ao salvar TDEE');
    } finally {
      setSaving(false);
    }
  };

  const isAlreadyApplied = config?.use_tdee_based_targets && 
    config?.tdee === Math.round(tdee) && 
    config?.activity_level === activityLevel;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <Calculator className="w-5 h-5 text-primary" />
          Calculadora TDEE
        </CardTitle>
        <CardDescription>
          Calcule seu gasto energético diário total baseado em metabolismo e nível de atividade
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Activity Level Selection */}
        <div className="space-y-3">
          <Label className="text-base font-medium">Nível de Atividade</Label>
          <RadioGroup 
            value={activityLevel} 
            onValueChange={(v) => setActivityLevel(v as ActivityLevel)}
            className="space-y-2"
          >
            {ACTIVITY_LEVELS.map((level) => (
              <div 
                key={level.value}
                className={cn(
                  'flex items-start space-x-3 rounded-lg border p-3 transition-colors cursor-pointer',
                  activityLevel === level.value 
                    ? 'border-primary bg-primary/5' 
                    : 'border-muted hover:border-primary/50'
                )}
                onClick={() => setActivityLevel(level.value)}
              >
                <RadioGroupItem value={level.value} id={level.value} className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor={level.value} className="font-medium cursor-pointer">
                    {level.label}
                    <span className="ml-2 text-xs text-muted-foreground">
                      (×{level.multiplier})
                    </span>
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {level.description}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>
        </div>

        {/* Advanced Options Toggle */}
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-muted-foreground"
        >
          <Info className="w-4 h-4 mr-2" />
          {showAdvanced ? 'Ocultar opções avançadas' : 'Mostrar opções avançadas'}
        </Button>

        {/* Advanced Options */}
        {showAdvanced && (
          <div className="space-y-4 p-4 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">
              Ajuste esses valores para cálculos mais precisos (usado apenas se não houver dados de bioimpedância)
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gender">Sexo</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={gender === 'male' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGender('male')}
                    className="flex-1"
                  >
                    Masc
                  </Button>
                  <Button
                    type="button"
                    variant={gender === 'female' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGender('female')}
                    className="flex-1"
                  >
                    Fem
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">Idade</Label>
                <Input
                  id="age"
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Altura (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        <div className="space-y-4">
          {/* BMR Card */}
          <div className="p-4 rounded-lg border bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Taxa Metabólica Basal (BMR)</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                {selectedBMR.source}
              </span>
            </div>
            <p className="font-display text-3xl">{selectedBMR.value.toFixed(0)} kcal/dia</p>
            <p className="text-xs text-muted-foreground mt-1">
              Energia gasta em repouso absoluto
            </p>
          </div>

          {/* TDEE Card */}
          <div className="p-4 rounded-lg gradient-dark text-white">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-5 h-5" />
              <span className="text-sm text-white/70">Gasto Energético Total (TDEE)</span>
            </div>
            <p className="font-display text-4xl">{tdee.toFixed(0)} kcal/dia</p>
            <p className="text-xs text-white/60 mt-1">
              BMR × {activityMultiplier} (nível de atividade)
            </p>
          </div>

          {/* Comparison with Current Targets */}
          {targetComparison && dailyTargets && (
            <div className={cn(
              'p-4 rounded-lg border',
              Math.abs(targetComparison.percentage) < 5 ? 'border-success/30 bg-success/5' :
              targetComparison.difference > 0 ? 'border-warning/30 bg-warning/5' :
              'border-primary/30 bg-primary/5'
            )}>
              <div className="flex items-center gap-2 mb-2">
                {Math.abs(targetComparison.percentage) < 5 ? (
                  <Minus className="w-4 h-4 text-success" />
                ) : targetComparison.difference > 0 ? (
                  <TrendingUp className="w-4 h-4 text-warning" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-primary" />
                )}
                <span className="text-sm font-medium">Comparação com Meta Atual</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Sua meta atual é de <strong>{dailyTargets.calories.toFixed(0)} kcal</strong>, 
                que representa{' '}
                <strong className={cn(
                  targetComparison.difference > 0 ? 'text-warning' : 'text-primary'
                )}>
                  {targetComparison.difference > 0 ? '+' : ''}{targetComparison.difference.toFixed(0)} kcal
                </strong>
                {' '}({targetComparison.percentage > 0 ? '+' : ''}{targetComparison.percentage.toFixed(1)}%) 
                em relação ao seu TDEE.
              </p>
            </div>
          )}

          {/* Suggested Targets */}
          {suggestedTargets && (
            <div className="p-4 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Sugestão para {suggestedTargets.phase}</span>
              </div>
              <p className="font-display text-2xl">{suggestedTargets.calories.toFixed(0)} kcal/dia</p>
              <p className="text-xs text-muted-foreground mt-1 mb-3">
                {suggestedTargets.description}
              </p>
              <Button
                onClick={handleApplySuggestion}
                disabled={saving || isAlreadyApplied}
                className={cn(
                  'w-full',
                  saved || isAlreadyApplied 
                    ? 'bg-success hover:bg-success text-white' 
                    : 'gradient-primary text-white'
                )}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Aplicando...
                  </>
                ) : saved || isAlreadyApplied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Aplicado!
                  </>
                ) : (
                  'Aplicar Sugestão'
                )}
              </Button>
            </div>
          )}
        </div>

        {/* BMR Comparison (Advanced) */}
        {showAdvanced && (
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Comparação de Fórmulas BMR</Label>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {bmrCalculations.bioimpedance && (
                <div className="p-2 rounded bg-primary/10">
                  <p className="font-medium">Bioimpedância</p>
                  <p>{bmrCalculations.bioimpedance.toFixed(0)} kcal</p>
                </div>
              )}
              {bmrCalculations.katchMcArdle && (
                <div className="p-2 rounded bg-muted">
                  <p className="font-medium">Katch-McArdle</p>
                  <p>{bmrCalculations.katchMcArdle.toFixed(0)} kcal</p>
                </div>
              )}
              <div className="p-2 rounded bg-muted">
                <p className="font-medium">Mifflin-St Jeor</p>
                <p>{bmrCalculations.mifflinStJeor.toFixed(0)} kcal</p>
              </div>
              <div className="p-2 rounded bg-muted">
                <p className="font-medium">Harris-Benedict</p>
                <p>{bmrCalculations.harrisBenedict.toFixed(0)} kcal</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
