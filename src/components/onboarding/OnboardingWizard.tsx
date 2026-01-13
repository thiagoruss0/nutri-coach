import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useUserConfiguration, MACRO_RANGES } from '@/hooks/useUserConfiguration';
import { ACTIVITY_LEVELS } from '@/components/TDEECalculator';
import type { ValidationField } from './types';
import { Target, Flame, Scale, Activity, Zap, Sparkles, User, AlertCircle, TrendingDown, TrendingUp, Calendar, Percent, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { TOTAL_STEPS } from './constants';
import { useOnboardingState } from './hooks/useOnboardingState';
import { useOnboardingValidation } from './hooks/useOnboardingValidation';
import { useOnboardingCalculations } from './hooks/useOnboardingCalculations';
import { ProgressBar } from './components/ProgressBar';
import { NavigationButtons } from './components/NavigationButtons';
import { StepIndicator } from './components/StepIndicator';
import { StepHeader } from './components/StepHeader';
import { DeadlineFeasibilityCard } from './components/DeadlineFeasibilityCard';

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const { config, updateConfig } = useUserConfiguration();
  
  const state = useOnboardingState(config);
  
  const validation = useOnboardingValidation({
    age: state.age,
    height: state.height,
    weight: state.weight,
    targetWeight: state.targetWeight,
    targetBodyFat: state.targetBodyFat,
    goalDeadline: state.goalDeadline,
    goal: state.goal,
    setErrors: state.setErrors,
  });

  const calculations = useOnboardingCalculations({
    weight: state.weight,
    height: state.height,
    age: state.age,
    gender: state.gender,
    activityLevel: state.activityLevel,
    deficitPercentage: state.deficitPercentage,
    goal: state.goal,
    targetWeight: state.targetWeight,
    goalDeadline: state.goalDeadline,
  });

  const handleNext = () => {
    if (state.step === 1 && !validation.validatePersonalData()) {
      return;
    }
    state.nextStep();
  };

  const handleComplete = async (skipTargetWeight = false) => {
    if (!skipTargetWeight) {
      if (state.targetWeight && !validation.validateTargetWeight()) return;
      if (state.targetBodyFat && !validation.validateTargetBodyFat()) return;
      if (state.goalDeadline && !validation.validateGoalDeadline()) return;
    }
    
    state.setSaving(true);
    try {
      const range = MACRO_RANGES[state.goal];
      const actualDeficit = state.goal === 'GANHO' ? -state.deficitPercentage / 100 : state.deficitPercentage / 100;
      
      await updateConfig({
        current_weight: parseFloat(state.weight) || 70,
        gender: state.gender,
        age: parseInt(state.age) || 30,
        height: parseFloat(state.height) || 175,
        goal: state.goal,
        protein_per_kg: range.protein.default,
        carbs_per_kg: range.carbs_per_kg.default,
        fat_per_kg: range.fat_per_kg.default,
        activity_level: state.activityLevel,
        tdee: calculations.estimatedTDEE,
        deficit_percentage: actualDeficit,
        use_tdee_based_targets: true,
        bmr_source: 'Mifflin-St Jeor',
        onboarding_completed: true,
        target_weight: state.targetWeight ? parseFloat(state.targetWeight) : null,
        target_body_fat: state.targetBodyFat ? parseFloat(state.targetBodyFat) : null,
        goal_deadline: state.goalDeadline || null,
      });
      
      toast.success('Configuração inicial concluída!');
      onComplete();
    } catch (error) {
      toast.error('Erro ao salvar configuração');
    } finally {
      state.setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg overflow-hidden">
        <ProgressBar step={state.step} totalSteps={TOTAL_STEPS} />
        
        <CardContent className="p-6 space-y-6">
          {/* Step 1: Personal Data */}
          {state.step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <StepHeader icon={User} title="Vamos te conhecer!" description="Esses dados são usados para calcular seu gasto energético" />
              
              <div className="space-y-3">
                <Label className="text-center block">Gênero</Label>
                <div className="grid grid-cols-2 gap-3">
                  {(['male', 'female'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => state.setGender(g)}
                      className={cn(
                        'p-4 rounded-xl border-2 transition-all text-center',
                        state.gender === g ? 'border-primary bg-primary/10' : 'border-muted hover:border-primary/50'
                      )}
                    >
                      <div className="font-display text-lg">{g === 'male' ? 'Masculino' : 'Feminino'}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {[
                  { id: 'age', label: 'Idade', value: state.age, setter: state.setAge, unit: 'anos', error: state.errors.age },
                  { id: 'height', label: 'Altura', value: state.height, setter: state.setHeight, unit: 'cm', error: state.errors.height },
                  { id: 'weight', label: 'Peso', value: state.weight, setter: state.setWeight, unit: 'kg', error: state.errors.weight, step: '0.1' },
                ].map((field) => (
                  <div key={field.id} className="space-y-2">
                    <Label htmlFor={field.id} className="text-center block text-sm">{field.label}</Label>
                    <div className="flex items-center gap-1">
                      <Input
                        id={field.id}
                        type="number"
                        step={field.step}
                        value={field.value}
                        onChange={(e) => { field.setter(e.target.value); state.clearError(field.id as ValidationField); }}
                        className={cn("text-center text-xl font-display h-12", field.error && "border-destructive")}
                      />
                      <span className="text-sm text-muted-foreground">{field.unit}</span>
                    </div>
                    {field.error && (
                      <div className="flex items-center gap-1 text-destructive text-xs">
                        <AlertCircle className="w-3 h-3" /><span>{field.error}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Goal */}
          {state.step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <StepHeader icon={Target} title="Qual seu objetivo?" description="Escolha o foco da sua dieta" />
              <div className="grid grid-cols-3 gap-3">
                {([
                  { value: 'CUT', icon: Flame, label: 'CUT', desc: 'Perder gordura', color: 'orange-500' },
                  { value: 'MANTER', icon: Scale, label: 'MANTER', desc: 'Manter peso', color: 'blue-500' },
                  { value: 'GANHO', icon: Zap, label: 'GANHO', desc: 'Ganhar massa', color: 'green-500' },
                ] as const).map((g) => (
                  <button
                    key={g.value}
                    onClick={() => state.handleGoalChange(g.value)}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all text-center',
                      state.goal === g.value ? 'border-primary bg-primary/10 scale-105' : 'border-muted hover:border-primary/50'
                    )}
                  >
                    <g.icon className={`w-8 h-8 mx-auto mb-2 text-${g.color}`} />
                    <div className="font-display text-lg">{g.label}</div>
                    <p className="text-xs text-muted-foreground">{g.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Activity Level */}
          {state.step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <StepHeader icon={Activity} title="Nível de Atividade" description="Quanto você se movimenta no dia a dia?" />
              <RadioGroup value={state.activityLevel} onValueChange={state.setActivityLevel} className="space-y-3">
                {ACTIVITY_LEVELS.map((level) => (
                  <div key={level.value} className="flex items-center space-x-3">
                    <RadioGroupItem value={level.value} id={level.value} />
                    <Label htmlFor={level.value} className={cn("flex-1 cursor-pointer p-3 rounded-lg border transition-all", state.activityLevel === level.value ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50")}>
                      <div className="font-medium">{level.label}</div>
                      <div className="text-xs text-muted-foreground">{level.description}</div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">TDEE Estimado</p>
                <p className="font-display text-3xl text-primary">{calculations.estimatedTDEE.toFixed(0)} kcal</p>
              </div>
            </div>
          )}

          {/* Step 4: Deficit */}
          {state.step === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <StepHeader icon={Sparkles} title="Ajuste Fino" description={state.goal === 'GANHO' ? 'Defina seu superávit calórico' : 'Defina seu déficit calórico'} />
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label>{state.goal === 'GANHO' ? 'Superávit' : 'Déficit'}: {state.deficitPercentage}%</Label>
                  <span className="text-sm text-muted-foreground">Sugestão: {state.getSuggestedDeficit(state.goal)}%</span>
                </div>
                <Slider value={[state.deficitPercentage]} onValueChange={(v) => state.setDeficitPercentage(v[0])} min={state.goal === 'MANTER' ? 0 : 5} max={state.goal === 'GANHO' ? 20 : 30} step={5} className="py-4" />
              </div>
              <div className="p-4 rounded-lg bg-muted space-y-3">
                <div className="flex justify-between"><span className="text-muted-foreground">TDEE Estimado</span><span className="font-medium">{calculations.estimatedTDEE.toFixed(0)} kcal</span></div>
                <div className="border-t border-border pt-2 flex justify-between"><span className="font-medium">Meta Diária</span><span className="font-display text-2xl text-primary">{calculations.targetCalories.toFixed(0)} kcal</span></div>
              </div>
            </div>
          )}

          {/* Step 5: Target Weight */}
          {state.step === 5 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <StepHeader icon={Target} title="Meta de Peso" description={state.goal === 'MANTER' ? 'Defina um peso alvo (opcional)' : state.goal === 'CUT' ? 'Quanto você quer pesar?' : 'Qual seu peso objetivo?'} />
              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">Peso Atual</p>
                <p className="font-display text-2xl">{state.weight} kg</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetWeight" className="text-center block">Meta de Peso</Label>
                <div className="flex items-center gap-2 max-w-xs mx-auto">
                  <Input id="targetWeight" type="number" step="0.1" value={state.targetWeight} onChange={(e) => { state.setTargetWeight(e.target.value); state.clearError('targetWeight'); }} className={cn("text-center text-xl font-display h-14", state.errors.targetWeight && "border-destructive")} />
                  <span className="text-lg text-muted-foreground">kg</span>
                </div>
                {state.errors.targetWeight && <div className="flex items-center justify-center gap-1 text-destructive text-sm"><AlertCircle className="w-4 h-4" /><span>{state.errors.targetWeight}</span></div>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="goalDeadline" className="text-center block flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4" />
                  Prazo para atingir a meta (opcional)
                </Label>
                <div className="max-w-xs mx-auto">
                  <Input
                    id="goalDeadline"
                    type="date"
                    value={state.goalDeadline}
                    min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                    onChange={(e) => {
                      state.setGoalDeadline(e.target.value);
                      state.clearError('goalDeadline');
                    }}
                    className={cn(
                      "text-center text-lg h-12",
                      state.errors.goalDeadline && "border-destructive"
                    )}
                  />
                </div>
                {state.errors.goalDeadline && (
                  <div className="flex items-center justify-center gap-1 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{state.errors.goalDeadline}</span>
                  </div>
                )}
              </div>
              {calculations.deadlineFeasibility && state.targetWeight && state.goal !== 'MANTER' && (
                <DeadlineFeasibilityCard feasibility={calculations.deadlineFeasibility} goal={state.goal} />
              )}
              <div className="text-center pt-2">
                <Button variant="ghost" size="sm" onClick={() => handleComplete(true)} disabled={state.saving} className="text-muted-foreground">Pular por enquanto</Button>
              </div>
            </div>
          )}

          <NavigationButtons step={state.step} totalSteps={TOTAL_STEPS} canProceed={validation.canProceed(state.step)} saving={state.saving} onNext={handleNext} onPrev={state.prevStep} onComplete={() => handleComplete(false)} />
          <StepIndicator step={state.step} totalSteps={TOTAL_STEPS} />
        </CardContent>
      </Card>
    </div>
  );
}
