import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useUserConfiguration, Phase, PHASE_PRESETS } from '@/hooks/useUserConfiguration';
import { ACTIVITY_LEVELS } from '@/components/TDEECalculator';
import { Target, Flame, Scale, Activity, Zap, ArrowLeft, ArrowRight, Sparkles, User, AlertCircle, TrendingDown, TrendingUp, Calendar, Percent, Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

// Validation constants
const VALIDATION_RANGES = {
  age: { min: 13, max: 100 },
  height: { min: 100, max: 250 },
  weight: { min: 30, max: 300 },
  targetWeight: { min: 30, max: 300 },
  targetBodyFat: { min: 3, max: 50 },
} as const;

interface ValidationErrors {
  age?: string;
  height?: string;
  weight?: string;
  targetWeight?: string;
  targetBodyFat?: string;
  goalDeadline?: string;
}

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const { config, updateConfig } = useUserConfiguration();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  
  // Form state - Personal data
  const [gender, setGender] = useState<'male' | 'female'>(config?.gender || 'male');
  const [age, setAge] = useState(config?.age?.toString() || '30');
  const [height, setHeight] = useState(config?.height?.toString() || '175');
  const [weight, setWeight] = useState(config?.current_weight?.toString() || '70');
  const [goal, setGoal] = useState<Phase>(config?.goal || 'CUT');
  const [activityLevel, setActivityLevel] = useState(config?.activity_level || 'moderate');
  const [deficitPercentage, setDeficitPercentage] = useState(20); // Default 20% deficit
  const [targetWeight, setTargetWeight] = useState(config?.target_weight?.toString() || '');
  const [targetBodyFat, setTargetBodyFat] = useState(config?.target_body_fat?.toString() || '');
  const [goalDeadline, setGoalDeadline] = useState(config?.goal_deadline || '');
  const [errors, setErrors] = useState<ValidationErrors>({});

  const totalSteps = 5;

  // Validation function
  const validatePersonalData = (): boolean => {
    const newErrors: ValidationErrors = {};
    const ageNum = parseInt(age);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    // Validate age (13-100 years)
    if (!age || isNaN(ageNum)) {
      newErrors.age = 'Por favor, informe sua idade';
    } else if (ageNum < VALIDATION_RANGES.age.min) {
      newErrors.age = `Idade mínima: ${VALIDATION_RANGES.age.min} anos`;
    } else if (ageNum > VALIDATION_RANGES.age.max) {
      newErrors.age = `Idade máxima: ${VALIDATION_RANGES.age.max} anos`;
    }

    // Validate height (100-250 cm)
    if (!height || isNaN(heightNum)) {
      newErrors.height = 'Por favor, informe sua altura';
    } else if (heightNum < VALIDATION_RANGES.height.min) {
      newErrors.height = `Altura mínima: ${VALIDATION_RANGES.height.min} cm`;
    } else if (heightNum > VALIDATION_RANGES.height.max) {
      newErrors.height = `Altura máxima: ${VALIDATION_RANGES.height.max} cm`;
    }

    // Validate weight (30-300 kg)
    if (!weight || isNaN(weightNum)) {
      newErrors.weight = 'Por favor, informe seu peso';
    } else if (weightNum < VALIDATION_RANGES.weight.min) {
      newErrors.weight = `Peso mínimo: ${VALIDATION_RANGES.weight.min} kg`;
    } else if (weightNum > VALIDATION_RANGES.weight.max) {
      newErrors.weight = `Peso máximo: ${VALIDATION_RANGES.weight.max} kg`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validatePersonalData()) {
      return;
    }
    setStep(s => s + 1);
  };

  // Calculate estimated TDEE using complete Mifflin-St Jeor formula
  const estimatedTDEE = useMemo(() => {
    const weightNum = parseFloat(weight) || 70;
    const heightNum = parseFloat(height) || 175;
    const ageNum = parseInt(age) || 30;
    
    // Mifflin-St Jeor formula
    const bmr = gender === 'male'
      ? (10 * weightNum) + (6.25 * heightNum) - (5 * ageNum) + 5
      : (10 * weightNum) + (6.25 * heightNum) - (5 * ageNum) - 161;
    
    const multiplier = ACTIVITY_LEVELS.find(l => l.value === activityLevel)?.multiplier || 1.55;
    return bmr * multiplier;
  }, [weight, height, age, gender, activityLevel]);

  // Calculate target calories based on deficit percentage
  const targetCalories = useMemo(() => {
    if (goal === 'GANHO') {
      return estimatedTDEE * (1 + deficitPercentage / 100);
    }
    return estimatedTDEE * (1 - deficitPercentage / 100);
  }, [estimatedTDEE, deficitPercentage, goal]);

  // Calculate estimated weekly weight change
  const weeklyWeightChange = useMemo(() => {
    const dailyDeficit = estimatedTDEE - targetCalories;
    return (dailyDeficit * 7) / 7700; // 7700 kcal ≈ 1kg
  }, [estimatedTDEE, targetCalories]);

  // Calculate estimated weeks to reach goal
  const estimatedWeeksToGoal = useMemo(() => {
    const currentWeightNum = parseFloat(weight);
    const targetWeightNum = parseFloat(targetWeight);
    
    if (!targetWeight || isNaN(targetWeightNum) || weeklyWeightChange === 0) {
      return null;
    }
    
    const weightDiff = Math.abs(currentWeightNum - targetWeightNum);
    const weeklyChange = Math.abs(weeklyWeightChange);
    
    return Math.ceil(weightDiff / weeklyChange);
  }, [weight, targetWeight, weeklyWeightChange]);

  // Calculate deadline feasibility
  const deadlineFeasibility = useMemo(() => {
    if (!goalDeadline || !estimatedWeeksToGoal) return null;
    
    const deadlineDate = new Date(goalDeadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const diffTime = deadlineDate.getTime() - today.getTime();
    const weeksUntilDeadline = Math.ceil(diffTime / (7 * 24 * 60 * 60 * 1000));
    
    let status: 'on_track' | 'tight' | 'insufficient';
    if (weeksUntilDeadline >= estimatedWeeksToGoal * 1.1) {
      status = 'on_track';
    } else if (weeksUntilDeadline >= estimatedWeeksToGoal) {
      status = 'tight';
    } else {
      status = 'insufficient';
    }
    
    return {
      feasible: weeksUntilDeadline >= estimatedWeeksToGoal,
      weeksUntilDeadline,
      estimatedWeeks: estimatedWeeksToGoal,
      weeksDifference: weeksUntilDeadline - estimatedWeeksToGoal,
      status,
    };
  }, [goalDeadline, estimatedWeeksToGoal]);

  // Validate goal deadline
  const validateGoalDeadline = (): boolean => {
    if (!goalDeadline) return true; // Optional
    
    const deadline = new Date(goalDeadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (deadline < today) {
      setErrors(prev => ({ ...prev, goalDeadline: 'A data limite deve ser no futuro' }));
      return false;
    }
    
    return true;
  };

  // Validate target weight
  const validateTargetWeight = (): boolean => {
    const newErrors: ValidationErrors = {};
    const currentWeightNum = parseFloat(weight);
    const targetWeightNum = parseFloat(targetWeight);

    if (targetWeight && !isNaN(targetWeightNum)) {
      if (targetWeightNum < VALIDATION_RANGES.targetWeight.min) {
        newErrors.targetWeight = `Meta mínima: ${VALIDATION_RANGES.targetWeight.min} kg`;
      } else if (targetWeightNum > VALIDATION_RANGES.targetWeight.max) {
        newErrors.targetWeight = `Meta máxima: ${VALIDATION_RANGES.targetWeight.max} kg`;
      } else if (targetWeightNum === currentWeightNum) {
        newErrors.targetWeight = 'Meta deve ser diferente do peso atual';
      } else if (goal === 'CUT' && targetWeightNum > currentWeightNum) {
        newErrors.targetWeight = 'Para CUT, a meta deve ser menor que o peso atual';
      } else if (goal === 'GANHO' && targetWeightNum < currentWeightNum) {
        newErrors.targetWeight = 'Para GANHO, a meta deve ser maior que o peso atual';
      }
    }

    setErrors(prev => ({ ...prev, ...newErrors }));
    return !newErrors.targetWeight;
  };

  // Validate target body fat
  const validateTargetBodyFat = (): boolean => {
    const newErrors: ValidationErrors = {};
    const targetBodyFatNum = parseFloat(targetBodyFat);

    if (targetBodyFat && !isNaN(targetBodyFatNum)) {
      if (targetBodyFatNum < VALIDATION_RANGES.targetBodyFat.min) {
        newErrors.targetBodyFat = `Meta mínima: ${VALIDATION_RANGES.targetBodyFat.min}%`;
      } else if (targetBodyFatNum > VALIDATION_RANGES.targetBodyFat.max) {
        newErrors.targetBodyFat = `Meta máxima: ${VALIDATION_RANGES.targetBodyFat.max}%`;
      }
    }

    setErrors(prev => ({ ...prev, ...newErrors }));
    return !newErrors.targetBodyFat;
  };

  // Get suggested deficit based on goal
  const getSuggestedDeficit = (selectedGoal: Phase) => {
    switch (selectedGoal) {
      case 'CUT': return 20;
      case 'MANTER': return 0;
      case 'GANHO': return 10;
      default: return 20;
    }
  };

  const handleGoalChange = (newGoal: Phase) => {
    setGoal(newGoal);
    setDeficitPercentage(getSuggestedDeficit(newGoal));
  };

  const handleComplete = async (skipTargetWeight = false) => {
    if (!skipTargetWeight) {
      if (targetWeight && !validateTargetWeight()) {
        return;
      }
      if (targetBodyFat && !validateTargetBodyFat()) {
        return;
      }
      if (goalDeadline && !validateGoalDeadline()) {
        return;
      }
    }
    
    setSaving(true);
    try {
      const preset = PHASE_PRESETS[goal];
      const actualDeficit = goal === 'GANHO' ? -deficitPercentage / 100 : deficitPercentage / 100;
      
      await updateConfig({
        current_weight: parseFloat(weight) || 70,
        gender,
        age: parseInt(age) || 30,
        height: parseFloat(height) || 175,
        goal,
        protein_per_kg: preset.protein_per_kg,
        carbs_per_kg: preset.carbs_per_kg,
        fat_per_kg: preset.fat_per_kg,
        activity_level: activityLevel,
        tdee: estimatedTDEE,
        deficit_percentage: actualDeficit,
        use_tdee_based_targets: true,
        bmr_source: 'Mifflin-St Jeor',
        onboarding_completed: true,
        target_weight: targetWeight ? parseFloat(targetWeight) : null,
        target_body_fat: targetBodyFat ? parseFloat(targetBodyFat) : null,
        goal_deadline: goalDeadline || null,
      });
      
      toast.success('Configuração inicial concluída!');
      onComplete();
    } catch (error) {
      toast.error('Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1: {
        const ageNum = parseInt(age);
        const heightNum = parseFloat(height);
        const weightNum = parseFloat(weight);
        return (
          !isNaN(ageNum) && ageNum >= VALIDATION_RANGES.age.min && ageNum <= VALIDATION_RANGES.age.max &&
          !isNaN(heightNum) && heightNum >= VALIDATION_RANGES.height.min && heightNum <= VALIDATION_RANGES.height.max &&
          !isNaN(weightNum) && weightNum >= VALIDATION_RANGES.weight.min && weightNum <= VALIDATION_RANGES.weight.max
        );
      }
      case 2: return true;
      case 3: return true;
      case 4: return true;
      case 5: return true; // Optional step
      default: return false;
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg overflow-hidden">
        {/* Progress bar */}
        <div className="h-2 bg-muted">
          <div 
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
        
        <CardContent className="p-6 space-y-6">
          {/* Step 1: Personal Data */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
                  <User className="w-8 h-8 text-white" />
                </div>
                <h2 className="font-display text-3xl">Vamos te conhecer!</h2>
                <p className="text-muted-foreground">Esses dados são usados para calcular seu gasto energético</p>
              </div>
              
              {/* Gender Selection */}
              <div className="space-y-3">
                <Label className="text-center block">Gênero</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setGender('male')}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all text-center',
                      gender === 'male' 
                        ? 'border-primary bg-primary/10' 
                        : 'border-muted hover:border-primary/50'
                    )}
                  >
                    <div className="font-display text-lg">Masculino</div>
                  </button>
                  <button
                    onClick={() => setGender('female')}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all text-center',
                      gender === 'female' 
                        ? 'border-primary bg-primary/10' 
                        : 'border-muted hover:border-primary/50'
                    )}
                  >
                    <div className="font-display text-lg">Feminino</div>
                  </button>
                </div>
              </div>

              {/* Age, Height, Weight */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age" className="text-center block text-sm">Idade</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      id="age"
                      type="number"
                      value={age}
                      onChange={(e) => {
                        setAge(e.target.value);
                        setErrors(prev => ({ ...prev, age: undefined }));
                      }}
                      className={cn(
                        "text-center text-xl font-display h-12",
                        errors.age && "border-destructive focus-visible:ring-destructive"
                      )}
                      placeholder="30"
                    />
                    <span className="text-sm text-muted-foreground">anos</span>
                  </div>
                  {errors.age && (
                    <div className="flex items-center gap-1 text-destructive text-xs">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.age}</span>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height" className="text-center block text-sm">Altura</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      id="height"
                      type="number"
                      value={height}
                      onChange={(e) => {
                        setHeight(e.target.value);
                        setErrors(prev => ({ ...prev, height: undefined }));
                      }}
                      className={cn(
                        "text-center text-xl font-display h-12",
                        errors.height && "border-destructive focus-visible:ring-destructive"
                      )}
                      placeholder="175"
                    />
                    <span className="text-sm text-muted-foreground">cm</span>
                  </div>
                  {errors.height && (
                    <div className="flex items-center gap-1 text-destructive text-xs">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.height}</span>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight" className="text-center block text-sm">Peso</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      id="weight"
                      type="number"
                      step="0.1"
                      value={weight}
                      onChange={(e) => {
                        setWeight(e.target.value);
                        setErrors(prev => ({ ...prev, weight: undefined }));
                      }}
                      className={cn(
                        "text-center text-xl font-display h-12",
                        errors.weight && "border-destructive focus-visible:ring-destructive"
                      )}
                      placeholder="70"
                    />
                    <span className="text-sm text-muted-foreground">kg</span>
                  </div>
                  {errors.weight && (
                    <div className="flex items-center gap-1 text-destructive text-xs">
                      <AlertCircle className="w-3 h-3" />
                      <span>{errors.weight}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Goal */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <h2 className="font-display text-3xl">Qual seu objetivo?</h2>
                <p className="text-muted-foreground">Escolha o foco da sua dieta</p>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => handleGoalChange('CUT')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all text-center',
                    goal === 'CUT' 
                      ? 'border-primary bg-primary/10 scale-105' 
                      : 'border-muted hover:border-primary/50'
                  )}
                >
                  <Flame className="w-8 h-8 mx-auto mb-2 text-orange-500" />
                  <div className="font-display text-lg">CUT</div>
                  <p className="text-xs text-muted-foreground">Perder gordura</p>
                </button>
                
                <button
                  onClick={() => handleGoalChange('MANTER')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all text-center',
                    goal === 'MANTER' 
                      ? 'border-secondary bg-secondary/10 scale-105' 
                      : 'border-muted hover:border-secondary/50'
                  )}
                >
                  <Scale className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                  <div className="font-display text-lg">MANTER</div>
                  <p className="text-xs text-muted-foreground">Manter peso</p>
                </button>
                
                <button
                  onClick={() => handleGoalChange('GANHO')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all text-center',
                    goal === 'GANHO' 
                      ? 'border-accent bg-accent/10 scale-105' 
                      : 'border-muted hover:border-accent/50'
                  )}
                >
                  <Zap className="w-8 h-8 mx-auto mb-2 text-green-500" />
                  <div className="font-display text-lg">GANHO</div>
                  <p className="text-xs text-muted-foreground">Ganhar massa</p>
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Activity Level */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
                  <Activity className="w-8 h-8 text-white" />
                </div>
                <h2 className="font-display text-3xl">Nível de Atividade</h2>
                <p className="text-muted-foreground">Quanto você se movimenta no dia a dia?</p>
              </div>
              
              <RadioGroup value={activityLevel} onValueChange={setActivityLevel} className="space-y-3">
                {ACTIVITY_LEVELS.map((level) => (
                  <div key={level.value} className="flex items-center space-x-3">
                    <RadioGroupItem value={level.value} id={level.value} />
                    <Label 
                      htmlFor={level.value} 
                      className={cn(
                        "flex-1 cursor-pointer p-3 rounded-lg border transition-all",
                        activityLevel === level.value 
                          ? "border-primary bg-primary/5" 
                          : "border-transparent hover:bg-muted/50"
                      )}
                    >
                      <div className="font-medium">{level.label}</div>
                      <div className="text-xs text-muted-foreground">{level.description}</div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>

              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">TDEE Estimado</p>
                <p className="font-display text-3xl text-primary">{estimatedTDEE.toFixed(0)} kcal</p>
                <p className="text-xs text-muted-foreground mt-1">
                  💡 Para cálculo mais preciso, faça uma bioimpedância depois
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Deficit/Surplus Adjustment */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="font-display text-3xl">Ajuste Fino</h2>
                <p className="text-muted-foreground">
                  {goal === 'GANHO' ? 'Defina seu superávit calórico' : 'Defina seu déficit calórico'}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Label>
                    {goal === 'GANHO' ? 'Superávit' : 'Déficit'}: {deficitPercentage}%
                  </Label>
                  <span className="text-sm text-muted-foreground">
                    Sugestão: {getSuggestedDeficit(goal)}%
                  </span>
                </div>
                
                <Slider
                  value={[deficitPercentage]}
                  onValueChange={(value) => setDeficitPercentage(value[0])}
                  min={goal === 'MANTER' ? 0 : 5}
                  max={goal === 'GANHO' ? 20 : 30}
                  step={5}
                  className="py-4"
                />

                {goal !== 'MANTER' && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{goal === 'GANHO' ? '5%' : '5%'}</span>
                    <span>{goal === 'GANHO' ? '20%' : '30%'}</span>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-lg bg-muted space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">TDEE Estimado</span>
                  <span className="font-medium">{estimatedTDEE.toFixed(0)} kcal</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    {goal === 'GANHO' ? 'Superávit' : 'Déficit'}
                  </span>
                  <span className={cn(
                    "font-medium",
                    goal === 'GANHO' ? 'text-green-500' : 'text-orange-500'
                  )}>
                    {goal === 'GANHO' ? '+' : '-'}{Math.abs(estimatedTDEE - targetCalories).toFixed(0)} kcal
                  </span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between items-center">
                  <span className="font-medium">Meta Diária</span>
                  <span className="font-display text-2xl text-primary">{targetCalories.toFixed(0)} kcal</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Estimativa semanal</span>
                  <span className={cn(
                    "font-medium",
                    weeklyWeightChange > 0 ? 'text-orange-500' : 'text-green-500'
                  )}>
                    {weeklyWeightChange > 0 ? '-' : '+'}{Math.abs(weeklyWeightChange).toFixed(2)} kg/semana
                  </span>
                </div>
              </div>

              {deficitPercentage > 25 && goal === 'CUT' && (
                <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/30 text-sm text-orange-600 dark:text-orange-400">
                  ⚠️ Déficits acima de 25% podem causar perda muscular e fadiga excessiva
                </div>
              )}
            </div>
          )}

          {/* Step 5: Target Weight */}
          {step === 5 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <h2 className="font-display text-3xl">Meta de Peso</h2>
                <p className="text-muted-foreground">
                  {goal === 'MANTER' 
                    ? 'Defina um peso alvo (opcional)' 
                    : goal === 'CUT' 
                      ? 'Quanto você quer pesar?' 
                      : 'Qual seu peso objetivo?'
                  }
                </p>
              </div>

              {/* Current weight display */}
              <div className="p-4 rounded-lg bg-muted/50 text-center">
                <p className="text-sm text-muted-foreground">Peso Atual</p>
                <p className="font-display text-2xl">{weight} kg</p>
              </div>

              {/* Target weight input */}
              <div className="space-y-2">
                <Label htmlFor="targetWeight" className="text-center block">Meta de Peso</Label>
                <div className="flex items-center gap-2 max-w-xs mx-auto">
                  <Input
                    id="targetWeight"
                    type="number"
                    step="0.1"
                    value={targetWeight}
                    onChange={(e) => {
                      setTargetWeight(e.target.value);
                      setErrors(prev => ({ ...prev, targetWeight: undefined }));
                    }}
                    className={cn(
                      "text-center text-xl font-display h-14",
                      errors.targetWeight && "border-destructive focus-visible:ring-destructive"
                    )}
                    placeholder={goal === 'CUT' ? String(parseFloat(weight) - 5) : goal === 'GANHO' ? String(parseFloat(weight) + 5) : weight}
                  />
                  <span className="text-lg text-muted-foreground">kg</span>
                </div>
                {errors.targetWeight && (
                  <div className="flex items-center justify-center gap-1 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{errors.targetWeight}</span>
                  </div>
                )}
              </div>

              {/* Estimation card */}
              {targetWeight && parseFloat(targetWeight) !== parseFloat(weight) && !errors.targetWeight && goal !== 'MANTER' && (
                <div className="p-4 rounded-lg bg-muted space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Estimativa</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-2">
                      {goal === 'CUT' ? (
                        <TrendingDown className="w-4 h-4 text-orange-500" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-green-500" />
                      )}
                      Diferença
                    </span>
                    <span className={cn(
                      "font-medium",
                      goal === 'CUT' ? 'text-orange-500' : 'text-green-500'
                    )}>
                      {goal === 'CUT' ? '-' : '+'}{Math.abs(parseFloat(weight) - parseFloat(targetWeight)).toFixed(1)} kg
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Ritmo</span>
                    <span className={cn(
                      "font-medium",
                      goal === 'CUT' ? 'text-orange-500' : 'text-green-500'
                    )}>
                      {goal === 'CUT' ? '-' : '+'}{Math.abs(weeklyWeightChange).toFixed(2)} kg/semana
                    </span>
                  </div>
                  
                  {estimatedWeeksToGoal && (
                    <div className="border-t border-border pt-3 flex justify-between items-center">
                      <span className="font-medium">Tempo estimado</span>
                      <div className="text-right">
                        <span className="font-display text-xl text-primary">
                          ~{estimatedWeeksToGoal} semanas
                        </span>
                        {estimatedWeeksToGoal >= 4 && (
                          <p className="text-xs text-muted-foreground">
                            (~{(estimatedWeeksToGoal / 4).toFixed(1)} meses)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Goal Deadline Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-medium">Data Limite (opcional)</span>
                </div>
                
                <Input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => {
                    setGoalDeadline(e.target.value);
                    setErrors(prev => ({ ...prev, goalDeadline: undefined }));
                  }}
                  min={new Date().toISOString().split('T')[0]}
                  className={cn(
                    "max-w-xs mx-auto text-center",
                    errors.goalDeadline && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                {errors.goalDeadline && (
                  <div className="flex items-center justify-center gap-1 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{errors.goalDeadline}</span>
                  </div>
                )}

                {/* Deadline Feasibility Analysis */}
                {deadlineFeasibility && targetWeight && goal !== 'MANTER' && (
                  <div className={cn(
                    "p-4 rounded-lg space-y-2 border",
                    deadlineFeasibility.status === 'on_track' && "bg-success/10 border-success/30",
                    deadlineFeasibility.status === 'tight' && "bg-warning/10 border-warning/30",
                    deadlineFeasibility.status === 'insufficient' && "bg-destructive/10 border-destructive/30"
                  )}>
                    <div className="flex items-center gap-2">
                      {deadlineFeasibility.status === 'on_track' && (
                        <>
                          <CheckCircle className="w-5 h-5 text-success" />
                          <span className="font-medium text-success">Ritmo adequado!</span>
                        </>
                      )}
                      {deadlineFeasibility.status === 'tight' && (
                        <>
                          <AlertTriangle className="w-5 h-5 text-warning" />
                          <span className="font-medium text-warning">Ritmo apertado</span>
                        </>
                      )}
                      {deadlineFeasibility.status === 'insufficient' && (
                        <>
                          <XCircle className="w-5 h-5 text-destructive" />
                          <span className="font-medium text-destructive">Ritmo insuficiente</span>
                        </>
                      )}
                    </div>
                    
                    <div className="text-sm space-y-1 text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Tempo até prazo:</span>
                        <span className="font-medium text-foreground">{deadlineFeasibility.weeksUntilDeadline} semanas</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tempo necessário:</span>
                        <span className="font-medium text-foreground">~{deadlineFeasibility.estimatedWeeks} semanas</span>
                      </div>
                    </div>
                    
                    {deadlineFeasibility.status === 'insufficient' && (
                      <p className="text-xs text-muted-foreground pt-2">
                        💡 Considere estender o prazo ou aumentar o {goal === 'CUT' ? 'déficit' : 'superávit'} no passo anterior
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Info message */}
              <div className="text-center text-sm text-muted-foreground">
                ℹ️ Você pode ajustar isso depois nas Configurações
              </div>

              {/* Target Body Fat Section */}
              <div className="border-t border-border pt-4 space-y-4">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground mb-2">
                    <Percent className="w-4 h-4" />
                    <span className="text-sm font-medium">Meta de Gordura Corporal (opcional)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 max-w-xs mx-auto">
                  <Input
                    id="targetBodyFat"
                    type="number"
                    step="0.1"
                    value={targetBodyFat}
                    onChange={(e) => {
                      setTargetBodyFat(e.target.value);
                      setErrors(prev => ({ ...prev, targetBodyFat: undefined }));
                    }}
                    className={cn(
                      "text-center text-xl font-display h-12",
                      errors.targetBodyFat && "border-destructive focus-visible:ring-destructive"
                    )}
                    placeholder={goal === 'CUT' ? '12' : '15'}
                  />
                  <span className="text-lg text-muted-foreground">%</span>
                </div>
                {errors.targetBodyFat && (
                  <div className="flex items-center justify-center gap-1 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{errors.targetBodyFat}</span>
                  </div>
                )}

                {targetBodyFat && (
                  <p className="text-center text-xs text-muted-foreground">
                    💡 Faça bioimpedâncias regularmente para acompanhar seu progresso
                  </p>
                )}
              </div>

              {/* Skip button */}
              <div className="text-center pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleComplete(true)}
                  disabled={saving}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Pular por enquanto
                </Button>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between pt-4">
            <Button
              variant="ghost"
              onClick={() => setStep(s => s - 1)}
              disabled={step === 1}
              className={step === 1 ? 'invisible' : ''}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>

            {step < totalSteps ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
              >
                Próximo
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={() => handleComplete(false)}
                disabled={saving}
                className="gradient-primary text-white"
              >
                {saving ? 'Salvando...' : 'Começar! 🚀'}
              </Button>
            )}
          </div>

          {/* Step indicator */}
          <div className="flex justify-center gap-2 pt-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-2 h-2 rounded-full transition-all',
                  i + 1 === step ? 'bg-primary w-4' : i + 1 < step ? 'bg-primary/50' : 'bg-muted'
                )}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
