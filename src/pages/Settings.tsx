import { useState, useEffect, useMemo, useCallback } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { useUserConfiguration, Phase, PHASE_PRESETS, MACRO_RANGES } from '@/hooks/useUserConfiguration';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { MacroSlider } from '@/components/MacroSlider';
import { SyncIndicator } from '@/components/SyncIndicator';
import { Settings as SettingsIcon, Target, Utensils, Save, Check, Calendar, Bell, Moon, Info, Download, Zap, Calculator, AlertTriangle, User, RotateCcw, Percent, Clock, CheckCircle, XCircle, TrendingDown, TrendingUp, ArrowRight, Lightbulb, RefreshCw, Scale, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Link, useNavigate } from 'react-router-dom';
import { ExportDataDialog } from '@/components/ExportDataDialog';
import { ACTIVITY_LEVELS } from '@/components/TDEECalculator';
import { toast } from 'sonner';

const WEEKDAYS = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
];

export default function Settings() {
  const navigate = useNavigate();
  const { config, loading, updateConfig, updateConfigDebounced, applyPhasePreset, updateDeficitPercentage, isSyncing, pendingCount, lastSaveStatus } = useUserConfiguration();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deficitSliderValue, setDeficitSliderValue] = useState(20);
  const [resettingOnboarding, setResettingOnboarding] = useState(false);
  
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState<Phase>('CUT');
  const [proteinPerKg, setProteinPerKg] = useState('');
  const [carbsPerKg, setCarbsPerKg] = useState('');
  const [fatPerKg, setFatPerKg] = useState('');
  const [trainingDays, setTrainingDays] = useState<number[]>([1, 3, 5]);
  const [supperEnabled, setSupperEnabled] = useState(false);
  
  // Goals
  const [targetWeight, setTargetWeight] = useState('');
  const [targetBodyFat, setTargetBodyFat] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [autoAdjustDeficit, setAutoAdjustDeficit] = useState(false);
  
  // Thresholds
  const [thresholdCarbsLow, setThresholdCarbsLow] = useState('0.90');
  const [thresholdProteinLow, setThresholdProteinLow] = useState('0.95');
  const [thresholdCaloriesLow, setThresholdCaloriesLow] = useState('0.90');
  const [thresholdCaloriesHigh, setThresholdCaloriesHigh] = useState('1.10');

  const handleRestartOnboarding = async () => {
    setResettingOnboarding(true);
    try {
      await updateConfig({ onboarding_completed: false });
      toast.success('Redirecionando para configuração inicial...');
      navigate('/');
    } catch (error) {
      toast.error('Erro ao reiniciar configuração');
    } finally {
      setResettingOnboarding(false);
    }
  };

  useEffect(() => {
    if (config) {
      setWeight(config.current_weight.toString());
      setGoal(config.goal);
      setProteinPerKg(config.protein_per_kg.toString());
      setCarbsPerKg(config.carbs_per_kg.toString());
      setFatPerKg(config.fat_per_kg.toString());
      setTrainingDays(config.training_days || [1, 3, 5]);
      setSupperEnabled(config.supper_enabled || false);
      setThresholdCarbsLow(config.threshold_carbs_low?.toString() || '0.90');
      setThresholdProteinLow(config.threshold_protein_low?.toString() || '0.95');
      setThresholdCaloriesLow(config.threshold_calories_low?.toString() || '0.90');
      setThresholdCaloriesHigh(config.threshold_calories_high?.toString() || '1.10');
      // Goals
      setTargetWeight(config.target_weight?.toString() || '');
      setTargetBodyFat(config.target_body_fat?.toString() || '');
      setGoalDeadline(config.goal_deadline || '');
      setAutoAdjustDeficit(config.auto_adjust_deficit || false);
      // Set deficit slider value (convert to positive percentage for display)
      const displayDeficit = config.deficit_percentage < 0 
        ? Math.abs(config.deficit_percentage * 100) 
        : config.deficit_percentage * 100;
      setDeficitSliderValue(displayDeficit);
    }
  }, [config]);

  const handlePhaseChange = async (newPhase: Phase) => {
    setGoal(newPhase);
    const preset = PHASE_PRESETS[newPhase];
    setProteinPerKg(preset.protein_per_kg.toString());
    setCarbsPerKg(preset.carbs_per_kg.toString());
    setFatPerKg(preset.fat_per_kg.toString());
  };

  // Calculate suggested phase based on target vs current weight
  const suggestedPhase = useMemo((): Phase | null => {
    if (!targetWeight || !weight) return null;
    
    const target = parseFloat(targetWeight);
    const current = parseFloat(weight);
    const diff = target - current;
    
    if (isNaN(diff)) return null;
    if (diff < -1) return 'CUT';
    if (diff > 1) return 'GANHO';
    return 'MANTER';
  }, [targetWeight, weight]);

  const phaseLabels: Record<Phase, string> = {
    'CUT': 'CUT (Perda)',
    'MANTER': 'MANTER',
    'GANHO': 'GANHO (Massa)'
  };

  const applyPhaseSuggestion = () => {
    if (suggestedPhase) {
      handlePhaseChange(suggestedPhase);
      toast.success(`Fase alterada para ${suggestedPhase}!`);
    }
  };

  const toggleTrainingDay = (day: number) => {
    setTrainingDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day) 
        : [...prev, day].sort()
    );
  };

  const handleSave = async () => {
    setSaving(true);
    
    // Check if weight was manually changed
    const weightChanged = parseFloat(weight) !== config?.current_weight;
    
    const result = await updateConfig({
      current_weight: parseFloat(weight) || 70,
      goal,
      protein_per_kg: parseFloat(proteinPerKg) || 2.0,
      carbs_per_kg: parseFloat(carbsPerKg) || 3.0,
      fat_per_kg: parseFloat(fatPerKg) || 0.8,
      training_days: trainingDays,
      supper_enabled: supperEnabled,
      threshold_carbs_low: parseFloat(thresholdCarbsLow) || 0.90,
      threshold_protein_low: parseFloat(thresholdProteinLow) || 0.95,
      threshold_calories_low: parseFloat(thresholdCaloriesLow) || 0.90,
      threshold_calories_high: parseFloat(thresholdCaloriesHigh) || 1.10,
      target_weight: targetWeight ? parseFloat(targetWeight) : null,
      target_body_fat: targetBodyFat ? parseFloat(targetBodyFat) : null,
      goal_deadline: goalDeadline || null,
      auto_adjust_deficit: autoAdjustDeficit,
      // Reset weight source if manually changed
      ...(weightChanged && {
        weight_source: 'manual' as const,
        weight_synced_at: null
      })
    });
    setSaving(false);
    
    if (result.success) {
      setSaved(true);
      toast.success('Configurações salvas com sucesso!');
      setTimeout(() => setSaved(false), 2000);
    } else {
      toast.error(`Erro ao salvar: ${result.error || 'Tente novamente'}`);
    }
  };

  // Calculate real carbs when TDEE is active (carbs = remaining calories after protein and fat)
  const calculatedTdeeCarbs = useMemo(() => {
    if (!config?.use_tdee_based_targets || !config?.tdee) return 0;
    
    const w = parseFloat(weight) || config.current_weight;
    const targetCalories = config.tdee * (1 - (config.deficit_percentage || 0));
    const protein = w * (parseFloat(proteinPerKg) || config.protein_per_kg);
    const fat = w * (parseFloat(fatPerKg) || config.fat_per_kg);
    const carbsCalories = Math.max(0, targetCalories - (protein * 4) - (fat * 9));
    
    return carbsCalories / 4;
  }, [config, weight, proteinPerKg, fatPerKg]);

  // Daily calories calculation - use TDEE-based when active
  const dailyCalories = useMemo(() => {
    if (!config) return 0;
    
    if (config.use_tdee_based_targets && config.tdee) {
      return config.tdee * (1 - (config.deficit_percentage || 0));
    }
    
    return (parseFloat(weight) * parseFloat(proteinPerKg) * 4) +
      (parseFloat(weight) * parseFloat(carbsPerKg) * 4) +
      (parseFloat(weight) * parseFloat(fatPerKg) * 9);
  }, [config, weight, proteinPerKg, carbsPerKg, fatPerKg]);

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

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-display text-4xl">Configurações</h1>
            <SyncIndicator 
              isSyncing={isSyncing} 
              pendingCount={pendingCount} 
              lastSaveStatus={lastSaveStatus} 
            />
          </div>
          <div className="flex items-center gap-2">
            <ExportDataDialog 
              trigger={
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Exportar Dados
                </Button>
              }
            />
            <Link to="/phases">
              <Button variant="outline" size="sm">
                <Info className="w-4 h-4 mr-2" />
                Entenda as Fases
              </Button>
            </Link>
          </div>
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
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => handlePhaseChange('CUT')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all',
                    goal === 'CUT' 
                      ? 'border-primary bg-primary/10' 
                      : 'border-muted hover:border-primary/50'
                  )}
                >
                  <div className="font-display text-xl mb-1">CUT</div>
                  <p className="text-xs text-muted-foreground">Perda de gordura</p>
                </button>
                <button
                  onClick={() => handlePhaseChange('MANTER')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all',
                    goal === 'MANTER' 
                      ? 'border-secondary bg-secondary/10' 
                      : 'border-muted hover:border-secondary/50'
                  )}
                >
                  <div className="font-display text-xl mb-1">MANTER</div>
                  <p className="text-xs text-muted-foreground">Manutenção</p>
                </button>
                <button
                  onClick={() => handlePhaseChange('GANHO')}
                  className={cn(
                    'p-4 rounded-xl border-2 transition-all',
                    goal === 'GANHO' 
                      ? 'border-accent bg-accent/10' 
                      : 'border-muted hover:border-accent/50'
                  )}
                >
                  <div className="font-display text-xl mb-1">GANHO</div>
                  <p className="text-xs text-muted-foreground">Ganho de massa</p>
                </button>
              </div>
            </div>

            {/* Weight with sync indicator */}
            <div className="space-y-2">
              <Label htmlFor="weight" className="flex items-center gap-2">
                Peso Atual (kg)
                {config?.weight_source && config.weight_source !== 'manual' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-secondary/20 text-secondary-foreground">
                    <RefreshCw className="w-3 h-3" />
                    {config.weight_source === 'evolution' ? 'Evolução' : 'Bioimpedância'}
                  </span>
                )}
              </Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="max-w-xs"
              />
              {config?.weight_synced_at && config.weight_source !== 'manual' && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Sincronizado em {format(new Date(config.weight_synced_at), "dd/MM 'às' HH:mm", { locale: ptBR })}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Body Composition Goals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Target className="w-5 h-5 text-accent" />
              Metas de Composição Corporal
            </CardTitle>
            <CardDescription>
              Defina suas metas de peso e gordura corporal para acompanhar seu progresso
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="targetWeight">Meta de Peso (kg)</Label>
                <Input
                  id="targetWeight"
                  type="number"
                  step="0.1"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  placeholder={goal === 'CUT' ? 'Ex: 70' : goal === 'GANHO' ? 'Ex: 80' : 'Ex: 75'}
                />
                {targetWeight && (
                  <p className="text-xs text-muted-foreground">
                    {parseFloat(targetWeight) < parseFloat(weight) && (
                      <span className="flex items-center gap-1 text-orange-500">
                        <TrendingDown className="w-3 h-3" />
                        -{(parseFloat(weight) - parseFloat(targetWeight)).toFixed(1)} kg
                      </span>
                    )}
                    {parseFloat(targetWeight) > parseFloat(weight) && (
                      <span className="flex items-center gap-1 text-green-500">
                        <TrendingUp className="w-3 h-3" />
                        +{(parseFloat(targetWeight) - parseFloat(weight)).toFixed(1)} kg
                      </span>
                    )}
                  </p>
                )}

                {/* Phase Suggestion Alert - Destacado com animação */}
                {targetWeight && suggestedPhase && goal !== suggestedPhase && (
                  <div className="relative overflow-hidden mt-3 p-4 rounded-xl 
                    bg-gradient-to-r from-warning/20 via-warning/10 to-accent/20 
                    border-2 border-warning/50 
                    animate-attention-pulse
                    shadow-lg shadow-warning/20">
                    
                    {/* Fundo animado decorativo */}
                    <div className="absolute inset-0 bg-gradient-to-r from-warning/5 to-accent/5 animate-pulse-glow pointer-events-none" />
                    
                    <div className="relative flex items-center gap-3">
                      {/* Ícone com destaque */}
                      <div className="flex-shrink-0 p-2 rounded-full bg-warning/30">
                        <AlertTriangle className="w-5 h-5 text-warning animate-bounce-subtle" />
                      </div>
                      
                      {/* Conteúdo */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground text-sm">
                          ⚠️ Inconsistência Detectada
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Sua meta sugere fase <span className="font-bold text-warning">{phaseLabels[suggestedPhase]}</span>
                        </p>
                      </div>
                      
                      {/* Botão de ação destacado */}
                      <Button 
                        size="sm" 
                        className="bg-warning text-warning-foreground hover:bg-warning/90 font-semibold shadow-md shrink-0"
                        onClick={applyPhaseSuggestion}
                      >
                        <ArrowRight className="w-4 h-4 mr-1" />
                        Aplicar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetBodyFat" className="flex items-center gap-1">
                  <Percent className="w-3 h-3" />
                  Meta de Gordura Corporal
                </Label>
                <Input
                  id="targetBodyFat"
                  type="number"
                  step="0.1"
                  value={targetBodyFat}
                  onChange={(e) => setTargetBodyFat(e.target.value)}
                  placeholder="Ex: 12"
                />
                <p className="text-xs text-muted-foreground">
                  Faça bioimpedâncias para acompanhar
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="goalDeadline" className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Data Limite
                </Label>
                <Input
                  id="goalDeadline"
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
                {goalDeadline && (
                  <p className="text-xs text-muted-foreground">
                    {(() => {
                      const deadline = new Date(goalDeadline);
                      const today = new Date();
                      const weeks = Math.ceil((deadline.getTime() - today.getTime()) / (7 * 24 * 60 * 60 * 1000));
                      return weeks > 0 ? `${weeks} semanas restantes` : 'Prazo expirado';
                    })()}
                  </p>
                )}
              </div>
            </div>

            {/* Pace Analysis */}
            {targetWeight && goal !== 'MANTER' && config?.tdee && config?.deficit_percentage !== undefined && (
              <div className="p-4 rounded-lg bg-muted/50 space-y-4">
                <div className="flex items-center gap-2 font-medium">
                  <Calculator className="w-4 h-4" />
                  <span>Análise de Ritmo</span>
                </div>
                
                {(() => {
                  const currentWeightNum = parseFloat(weight);
                  const targetWeightNum = parseFloat(targetWeight);
                  const weightDiff = Math.abs(currentWeightNum - targetWeightNum);
                  
                  // Calculate weekly change based on deficit
                  const dailyDeficit = config.tdee * Math.abs(config.deficit_percentage);
                  const weeklyChange = (dailyDeficit * 7) / 7700; // 7700 kcal ≈ 1kg
                  const weeksRequired = Math.ceil(weightDiff / weeklyChange);
                  
                  let weeksAvailable = null;
                  let paceStatus: 'on_track' | 'tight' | 'insufficient' | 'no_deadline' = 'no_deadline';
                  
                  if (goalDeadline) {
                    const deadline = new Date(goalDeadline);
                    const today = new Date();
                    weeksAvailable = Math.ceil((deadline.getTime() - today.getTime()) / (7 * 24 * 60 * 60 * 1000));
                    
                    if (weeksAvailable >= weeksRequired * 1.1) {
                      paceStatus = 'on_track';
                    } else if (weeksAvailable >= weeksRequired) {
                      paceStatus = 'tight';
                    } else {
                      paceStatus = 'insufficient';
                    }
                  }
                  
                  return (
                    <>
                      <div className="grid gap-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Peso atual → Meta:</span>
                          <span className="font-medium">{currentWeightNum} kg → {targetWeightNum} kg ({goal === 'CUT' ? '-' : '+'}{weightDiff.toFixed(1)} kg)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Ritmo atual:</span>
                          <span className={cn("font-medium", goal === 'CUT' ? 'text-orange-500' : 'text-green-500')}>
                            {goal === 'CUT' ? '-' : '+'}{weeklyChange.toFixed(2)} kg/semana
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Tempo necessário:</span>
                          <span className="font-medium">~{weeksRequired} semanas ({(weeksRequired / 4).toFixed(1)} meses)</span>
                        </div>
                        {weeksAvailable !== null && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Tempo até prazo:</span>
                            <span className="font-medium">{weeksAvailable} semanas</span>
                          </div>
                        )}
                      </div>
                      
                      {paceStatus !== 'no_deadline' && (
                        <div className={cn(
                          "flex items-center gap-2 p-3 rounded-lg",
                          paceStatus === 'on_track' && "bg-success/10 text-success",
                          paceStatus === 'tight' && "bg-warning/10 text-warning",
                          paceStatus === 'insufficient' && "bg-destructive/10 text-destructive"
                        )}>
                          {paceStatus === 'on_track' && <CheckCircle className="w-5 h-5" />}
                          {paceStatus === 'tight' && <AlertTriangle className="w-5 h-5" />}
                          {paceStatus === 'insufficient' && <XCircle className="w-5 h-5" />}
                          <span className="font-medium">
                            {paceStatus === 'on_track' && 'Ritmo adequado para atingir a meta!'}
                            {paceStatus === 'tight' && 'Ritmo apertado - considere ajustar o déficit'}
                            {paceStatus === 'insufficient' && 'Ritmo insuficiente - aumente o déficit ou estenda o prazo'}
                          </span>
                        </div>
                      )}
                      
                      {paceStatus === 'no_deadline' && (
                        <p className="text-xs text-muted-foreground">
                          💡 Defina uma data limite para análise de viabilidade
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* Auto-adjust deficit toggle */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border">
              <div className="space-y-0.5">
                <Label htmlFor="autoAdjust" className="font-medium flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  Ajuste automático de déficit
                </Label>
                <p className="text-xs text-muted-foreground">
                  Quando o ritmo estiver abaixo do esperado nos check-ins semanais, ajustar automaticamente o déficit
                </p>
              </div>
              <Switch
                id="autoAdjust"
                checked={autoAdjustDeficit}
                onCheckedChange={setAutoAdjustDeficit}
              />
            </div>
          </CardContent>
        </Card>

        {/* Training Days */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Calendar className="w-5 h-5 text-secondary" />
              Dias de Treino
            </CardTitle>
            <CardDescription>
              Selecione os dias da semana em que você treina (alertas de carbo são mais críticos nesses dias)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <button
                  key={day.value}
                  onClick={() => toggleTrainingDay(day.value)}
                  className={cn(
                    'w-12 h-12 rounded-lg font-medium transition-all',
                    trainingDays.includes(day.value)
                      ? 'gradient-primary text-white'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Macros with Sliders - TDEE Based */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Utensils className="w-5 h-5 text-secondary" />
              Metas de Macros
            </CardTitle>
            <CardDescription>
              {config?.use_tdee_based_targets && config?.tdee 
                ? 'Ajuste proteína e gordura dentro dos ranges científicos. Carboidratos são calculados automaticamente.'
                : 'Configure quantos gramas de cada macro por kg de peso corporal'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Current Phase Ranges Info */}
            {config?.use_tdee_based_targets && config?.tdee && (
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/30 space-y-2">
                <div className="flex items-center gap-2 font-medium text-accent">
                  <Activity className="w-4 h-4" />
                  <span>Ranges da Fase {goal}</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Proteína:</span>
                    <span className="ml-1 font-medium">{MACRO_RANGES[goal].protein.min}-{MACRO_RANGES[goal].protein.max} g/kg</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Gordura:</span>
                    <span className="ml-1 font-medium">{(MACRO_RANGES[goal].fat_pct.min * 100).toFixed(0)}-{(MACRO_RANGES[goal].fat_pct.max * 100).toFixed(0)}% cal</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Déficit:</span>
                    <span className="ml-1 font-medium">
                      {goal === 'GANHO' 
                        ? `+${Math.abs(MACRO_RANGES[goal].deficit.min * 100).toFixed(0)}-${Math.abs(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                        : goal === 'MANTER'
                        ? `±${(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                        : `${(MACRO_RANGES[goal].deficit.min * 100).toFixed(0)}-${(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                      }
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TDEE-based sliders with auto-save */}
            {config?.use_tdee_based_targets && config?.tdee ? (
              <div className="space-y-8">
                {/* Protein Slider with MacroSlider component */}
                <MacroSlider
                  label="Proteína"
                  value={parseFloat(proteinPerKg) || MACRO_RANGES[goal].protein.default}
                  onChange={(value) => {
                    setProteinPerKg(value.toFixed(1));
                    updateConfigDebounced({ protein_per_kg: value });
                  }}
                  min={MACRO_RANGES[goal].protein.min}
                  max={MACRO_RANGES[goal].protein.max}
                  step={0.1}
                  unit="g/kg"
                  colorClass="protein"
                  weight={parseFloat(weight) || 70}
                  dailyCalories={dailyCalories}
                  showDailyGrams
                  isSaving={isSyncing}
                />

                {/* Fat Percentage Slider with MacroSlider component */}
                {(() => {
                  // Calculate current fat percentage of calories
                  const currentFatGrams = parseFloat(weight) * parseFloat(fatPerKg);
                  const currentFatCals = currentFatGrams * 9;
                  const currentFatPct = dailyCalories > 0 ? (currentFatCals / dailyCalories) : MACRO_RANGES[goal].fat_pct.default;
                  const clampedFatPct = Math.max(MACRO_RANGES[goal].fat_pct.min, Math.min(MACRO_RANGES[goal].fat_pct.max, currentFatPct)) * 100;
                  
                  return (
                    <MacroSlider
                      label="Gorduras (% das calorias)"
                      value={clampedFatPct}
                      onChange={(value) => {
                        // Convert % back to g/kg
                        const fatPct = value / 100;
                        const fatCals = dailyCalories * fatPct;
                        const fatGrams = fatCals / 9;
                        const fatPerKgValue = fatGrams / (parseFloat(weight) || 70);
                        // Ensure minimum fat per kg for health
                        const finalFatPerKg = Math.max(MACRO_RANGES[goal].fat_min_per_kg, fatPerKgValue);
                        setFatPerKg(finalFatPerKg.toFixed(2));
                        updateConfigDebounced({ fat_per_kg: finalFatPerKg });
                      }}
                      min={MACRO_RANGES[goal].fat_pct.min * 100}
                      max={MACRO_RANGES[goal].fat_pct.max * 100}
                      step={1}
                      unit="%"
                      colorClass="fat"
                      weight={parseFloat(weight) || 70}
                      dailyCalories={dailyCalories}
                      showDailyGrams
                      showPercentage
                      isSaving={isSyncing}
                    />
                  );
                })()}

                {/* Carbs - Calculated Automatically */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-carbs font-medium flex items-center gap-2">
                      Carboidratos
                      <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full font-normal">
                        Automático
                      </span>
                    </Label>
                    <div className="text-right">
                      <span className="font-display text-2xl text-carbs">{calculatedTdeeCarbs.toFixed(0)}</span>
                      <span className="text-sm text-muted-foreground ml-1">g/dia</span>
                    </div>
                  </div>
                  
                  <div className="p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Por kg de peso:</span>
                      <span className="font-medium text-carbs">
                        {(calculatedTdeeCarbs / (parseFloat(weight) || 70)).toFixed(1)} g/kg
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-muted-foreground">Calorias de carbs:</span>
                      <span className="font-medium">
                        {(calculatedTdeeCarbs * 4).toFixed(0)} kcal ({dailyCalories > 0 ? ((calculatedTdeeCarbs * 4 / dailyCalories) * 100).toFixed(0) : 0}%)
                      </span>
                    </div>
                  </div>

                  {/* Warning if carbs are below minimum for CUT */}
                  {goal === 'CUT' && (calculatedTdeeCarbs / (parseFloat(weight) || 70)) < MACRO_RANGES.CUT.carbs_min_per_kg && (
                    <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-warning">Carbs abaixo do mínimo recomendado</p>
                        <p className="text-muted-foreground">
                          Mínimo de {MACRO_RANGES.CUT.carbs_min_per_kg} g/kg ({(MACRO_RANGES.CUT.carbs_min_per_kg * (parseFloat(weight) || 70)).toFixed(0)}g) 
                          é recomendado para manter energia nos treinos. Considere reduzir proteína ou gordura.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* MacroSlider inputs when TDEE is not active - with phase-specific ranges */
              <div className="space-y-8">
                {/* Info box com ranges da fase */}
                <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-sm font-medium mb-2">Ranges recomendados para {goal}</p>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Proteína:</span>
                      <span className="ml-1 font-medium text-protein">
                        {MACRO_RANGES[goal].protein.min}-{MACRO_RANGES[goal].protein.max} g/kg
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Carbs:</span>
                      <span className="ml-1 font-medium text-carbs">
                        {MACRO_RANGES[goal].carbs_per_kg.min}-{MACRO_RANGES[goal].carbs_per_kg.max} g/kg
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Gordura:</span>
                      <span className="ml-1 font-medium text-fat">
                        {MACRO_RANGES[goal].fat_per_kg.min}-{MACRO_RANGES[goal].fat_per_kg.max} g/kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proteína Slider */}
                <MacroSlider
                  label="Proteína"
                  value={parseFloat(proteinPerKg) || MACRO_RANGES[goal].protein.default}
                  onChange={(value) => {
                    setProteinPerKg(value.toFixed(1));
                    updateConfigDebounced({ protein_per_kg: value });
                  }}
                  min={MACRO_RANGES[goal].protein.min}
                  max={MACRO_RANGES[goal].protein.max}
                  step={0.1}
                  unit="g/kg"
                  colorClass="protein"
                  weight={parseFloat(weight) || 70}
                  showDailyGrams
                  isSaving={isSyncing}
                />

                {/* Carboidratos Slider */}
                <MacroSlider
                  label="Carboidratos"
                  value={parseFloat(carbsPerKg) || MACRO_RANGES[goal].carbs_per_kg.default}
                  onChange={(value) => {
                    setCarbsPerKg(value.toFixed(1));
                    updateConfigDebounced({ carbs_per_kg: value });
                  }}
                  min={MACRO_RANGES[goal].carbs_per_kg.min}
                  max={MACRO_RANGES[goal].carbs_per_kg.max}
                  step={0.1}
                  unit="g/kg"
                  colorClass="carbs"
                  weight={parseFloat(weight) || 70}
                  showDailyGrams
                  isSaving={isSyncing}
                />

                {/* Gorduras Slider */}
                <MacroSlider
                  label="Gorduras"
                  value={parseFloat(fatPerKg) || MACRO_RANGES[goal].fat_per_kg.default}
                  onChange={(value) => {
                    setFatPerKg(value.toFixed(2));
                    updateConfigDebounced({ fat_per_kg: value });
                  }}
                  min={MACRO_RANGES[goal].fat_per_kg.min}
                  max={MACRO_RANGES[goal].fat_per_kg.max}
                  step={0.05}
                  unit="g/kg"
                  colorClass="fat"
                  weight={parseFloat(weight) || 70}
                  showDailyGrams
                  isSaving={isSyncing}
                />
              </div>
            )}

            {/* Daily totals summary */}
            <div className="mt-6 p-4 rounded-lg bg-muted">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total de calorias diárias</p>
                  <span className="font-display text-3xl text-foreground">
                    {isNaN(dailyCalories) ? 0 : dailyCalories.toFixed(0)} kcal
                  </span>
                </div>
                {config?.use_tdee_based_targets && config?.tdee && (
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Proteína</p>
                      <p className="font-medium text-protein">
                        {((parseFloat(weight) || 0) * (parseFloat(proteinPerKg) || 0) * 4).toFixed(0)} kcal
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Gordura</p>
                      <p className="font-medium text-fat">
                        {((parseFloat(weight) || 0) * (parseFloat(fatPerKg) || 0) * 9).toFixed(0)} kcal
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Carbs</p>
                      <p className="font-medium text-carbs">
                        {(calculatedTdeeCarbs * 4).toFixed(0)} kcal
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* TDEE Calculation Method */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Zap className="w-5 h-5 text-accent" />
              Método de Cálculo Calórico
            </CardTitle>
            <CardDescription>
              Escolha como suas metas calóricas são calculadas
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                onClick={() => config && updateConfig({ use_tdee_based_targets: false })}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all',
                  !config?.use_tdee_based_targets
                    ? 'border-primary bg-primary/10'
                    : 'border-muted hover:border-primary/50'
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Utensils className="w-5 h-5" />
                  <span className="font-display text-lg">Por Macros (g/kg)</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Calorias calculadas a partir dos macros definidos por kg de peso corporal
                </p>
              </button>
              <button
                onClick={() => {
                  if (config?.tdee) {
                    updateConfig({ use_tdee_based_targets: true });
                  }
                }}
                disabled={!config?.tdee}
                className={cn(
                  'p-4 rounded-xl border-2 text-left transition-all',
                  config?.use_tdee_based_targets
                    ? 'border-accent bg-accent/10'
                    : 'border-muted hover:border-accent/50',
                  !config?.tdee && 'opacity-50 cursor-not-allowed'
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Calculator className="w-5 h-5" />
                  <span className="font-display text-lg">Baseado em TDEE</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {config?.tdee 
                    ? 'Déficit/superávit calculado sobre seu gasto energético real'
                    : 'Configure seu TDEE na página de Bioimpedância primeiro'
                  }
                </p>
              </button>
            </div>

            {config?.use_tdee_based_targets && config?.tdee && (
              <div className="space-y-6">
                {/* TDEE Info */}
                <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">TDEE Atual:</span>
                      <span className="font-display text-lg ml-2">{config.tdee.toFixed(0)} kcal</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Nível de Atividade:</span>
                      <span className="font-medium ml-2">
                        {ACTIVITY_LEVELS.find(l => l.value === config.activity_level)?.label || config.activity_level}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Fonte BMR:</span>
                      <span className="font-medium ml-2">{config.bmr_source || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Déficit/Superávit:</span>
                      <span className="font-medium ml-2">
                        {config.deficit_percentage > 0 
                          ? `-${(config.deficit_percentage * 100).toFixed(0)}%` 
                          : config.deficit_percentage < 0 
                          ? `+${Math.abs(config.deficit_percentage * 100).toFixed(0)}%`
                          : '0%'
                        }
                      </span>
                    </div>
                  </div>
                  <Link to="/bioimpedance">
                    <Button variant="outline" size="sm" className="mt-2">
                      <Calculator className="w-4 h-4 mr-2" />
                      Recalcular TDEE
                    </Button>
                  </Link>
                </div>

                {/* Deficit/Surplus Slider */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">
                      {goal === 'GANHO' ? 'Superávit Calórico' : 'Déficit Calórico'}
                    </Label>
                    <span className="text-sm text-muted-foreground">
                      Sugestão: {goal === 'CUT' ? '20%' : goal === 'GANHO' ? '10%' : '0%'}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-display">
                        {goal === 'GANHO' ? '+' : '-'}{deficitSliderValue}%
                      </span>
                      <div className="flex gap-2">
                        {goal === 'CUT' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(15)}
                              className={cn(deficitSliderValue === 15 && 'border-primary')}
                            >
                              -15%
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(20)}
                              className={cn(deficitSliderValue === 20 && 'border-primary')}
                            >
                              -20%
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(25)}
                              className={cn(deficitSliderValue === 25 && 'border-primary')}
                            >
                              -25%
                            </Button>
                          </>
                        )}
                        {goal === 'MANTER' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(5)}
                              className={cn(deficitSliderValue === 5 && 'border-primary')}
                            >
                              ±5%
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(0)}
                              className={cn(deficitSliderValue === 0 && 'border-primary')}
                            >
                              0%
                            </Button>
                          </>
                        )}
                        {goal === 'GANHO' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(10)}
                              className={cn(deficitSliderValue === 10 && 'border-primary')}
                            >
                              +10%
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setDeficitSliderValue(15)}
                              className={cn(deficitSliderValue === 15 && 'border-primary')}
                            >
                              +15%
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <Slider
                      value={[deficitSliderValue]}
                      onValueChange={(value) => setDeficitSliderValue(value[0])}
                      min={goal === 'MANTER' ? 0 : 5}
                      max={goal === 'GANHO' ? 20 : 30}
                      step={1}
                      className="py-4"
                    />
                    
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{goal === 'GANHO' ? '+5%' : goal === 'MANTER' ? '0%' : '-5%'}</span>
                      <span>{goal === 'GANHO' ? '+20%' : goal === 'MANTER' ? '10%' : '-30%'}</span>
                    </div>
                  </div>

                  {/* Calculated values */}
                  <div className="p-4 rounded-lg bg-muted space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">TDEE</span>
                      <span className="font-medium">{config.tdee.toFixed(0)} kcal</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">
                        {goal === 'GANHO' ? 'Superávit' : 'Déficit'}
                      </span>
                      <span className={cn(
                        "font-medium",
                        goal === 'GANHO' ? 'text-green-500' : 'text-orange-500'
                      )}>
                        {goal === 'GANHO' ? '+' : '-'}{(config.tdee * deficitSliderValue / 100).toFixed(0)} kcal
                      </span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between items-center">
                      <span className="font-medium">Meta Diária</span>
                      <span className="font-display text-xl text-primary">
                        {goal === 'GANHO' 
                          ? (config.tdee * (1 + deficitSliderValue / 100)).toFixed(0)
                          : (config.tdee * (1 - deficitSliderValue / 100)).toFixed(0)
                        } kcal
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Estimativa semanal</span>
                      <span className={cn(
                        "font-medium",
                        goal === 'GANHO' ? 'text-green-500' : 'text-orange-500'
                      )}>
                        {goal === 'GANHO' ? '+' : '-'}{((config.tdee * deficitSliderValue / 100 * 7) / 7700).toFixed(2)} kg
                      </span>
                    </div>
                  </div>

                  {deficitSliderValue > 25 && goal === 'CUT' && (
                    <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-orange-600 dark:text-orange-400">
                        Déficits acima de 25% podem causar perda muscular e fadiga excessiva
                      </p>
                    </div>
                  )}

                  <Button
                    onClick={async () => {
                      const actualPercentage = goal === 'GANHO' 
                        ? -deficitSliderValue / 100 
                        : deficitSliderValue / 100;
                      await updateDeficitPercentage(actualPercentage);
                      toast.success('Déficit atualizado com sucesso!');
                    }}
                    variant="outline"
                    className="w-full"
                    disabled={
                      (goal === 'GANHO' && config.deficit_percentage === -deficitSliderValue / 100) ||
                      (goal !== 'GANHO' && config.deficit_percentage === deficitSliderValue / 100)
                    }
                  >
                    Aplicar Alteração
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Supper (Ceia) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Moon className="w-5 h-5 text-secondary" />
              Ceia (Opcional)
            </CardTitle>
            <CardDescription>
              Habilite a ceia como refeição adicional após o jantar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Switch
                checked={supperEnabled}
                onCheckedChange={setSupperEnabled}
              />
              <span className="text-sm text-muted-foreground">
                {supperEnabled ? 'Ceia habilitada' : 'Ceia desabilitada'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Alert Thresholds */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Bell className="w-5 h-5 text-warning" />
              Tolerâncias para Alertas
            </CardTitle>
            <CardDescription>
              Configure os limites para disparo de alertas (valores em % do planejado)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label className="text-carbs">Carbo Baixo</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={thresholdCarbsLow}
                    onChange={(e) => setThresholdCarbsLow(e.target.value)}
                  />
                  <span className="text-sm text-muted-foreground">
                    ({((parseFloat(thresholdCarbsLow) || 0) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-protein">Proteína Baixa</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={thresholdProteinLow}
                    onChange={(e) => setThresholdProteinLow(e.target.value)}
                  />
                  <span className="text-sm text-muted-foreground">
                    ({((parseFloat(thresholdProteinLow) || 0) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Calorias Baixas</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={thresholdCaloriesLow}
                    onChange={(e) => setThresholdCaloriesLow(e.target.value)}
                  />
                  <span className="text-sm text-muted-foreground">
                    ({((parseFloat(thresholdCaloriesLow) || 0) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Calorias Altas</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="1"
                    max="2"
                    value={thresholdCaloriesHigh}
                    onChange={(e) => setThresholdCaloriesHigh(e.target.value)}
                  />
                  <span className="text-sm text-muted-foreground">
                    ({((parseFloat(thresholdCaloriesHigh) || 0) * 100).toFixed(0)}%)
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal Data */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <User className="w-5 h-5 text-primary" />
              Dados Pessoais
            </CardTitle>
            <CardDescription>
              Seus dados usados para cálculo do TDEE
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Gênero</p>
                <p className="font-display text-lg">
                  {config?.gender === 'male' ? 'Masculino' : config?.gender === 'female' ? 'Feminino' : '-'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Idade</p>
                <p className="font-display text-lg">{config?.age || '-'} anos</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Altura</p>
                <p className="font-display text-lg">{config?.height || '-'} cm</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <p className="text-xs text-muted-foreground mb-1">Peso</p>
                <p className="font-display text-lg">{config?.current_weight || '-'} kg</p>
              </div>
            </div>
            
            <div className="pt-2">
              <Button
                variant="outline"
                onClick={handleRestartOnboarding}
                disabled={resettingOnboarding}
                className="w-full sm:w-auto"
              >
                <RotateCcw className={cn("w-4 h-4 mr-2", resettingOnboarding && "animate-spin")} />
                {resettingOnboarding ? 'Redirecionando...' : 'Refazer Configuração Inicial'}
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Refaça o wizard de configuração inicial para recalcular seu TDEE com novos dados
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
