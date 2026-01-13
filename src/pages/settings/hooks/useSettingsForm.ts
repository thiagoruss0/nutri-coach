import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Phase, PHASE_PRESETS, UserConfiguration } from '@/hooks/useUserConfiguration';
import { SettingsFormState, SettingsFormActions } from '../types';

interface UseSettingsFormProps {
  config: UserConfiguration | null;
  updateConfig: (updates: Partial<UserConfiguration>) => Promise<{ success: boolean; error?: string }>;
  applyPhasePreset: (phase: Phase) => Promise<void>;
}

export function useSettingsForm({ config, updateConfig, applyPhasePreset }: UseSettingsFormProps) {
  const navigate = useNavigate();
  
  // Form state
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
  const [deficitSliderValue, setDeficitSliderValue] = useState(20);
  
  // Thresholds
  const [thresholdCarbsLow, setThresholdCarbsLow] = useState('0.90');
  const [thresholdProteinLow, setThresholdProteinLow] = useState('0.95');
  const [thresholdCaloriesLow, setThresholdCaloriesLow] = useState('0.90');
  const [thresholdCaloriesHigh, setThresholdCaloriesHigh] = useState('1.10');
  
  // UI states
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resettingOnboarding, setResettingOnboarding] = useState(false);

  // Initialize from config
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
      setTargetWeight(config.target_weight?.toString() || '');
      setTargetBodyFat(config.target_body_fat?.toString() || '');
      setGoalDeadline(config.goal_deadline || '');
      setAutoAdjustDeficit(config.auto_adjust_deficit || false);
      
      const displayDeficit = config.deficit_percentage < 0 
        ? Math.abs(config.deficit_percentage * 100) 
        : config.deficit_percentage * 100;
      setDeficitSliderValue(displayDeficit);
    }
  }, [config]);

  const handlePhaseChange = useCallback(async (newPhase: Phase) => {
    setGoal(newPhase);
    const preset = PHASE_PRESETS[newPhase];
    setProteinPerKg(preset.protein_per_kg.toString());
    setCarbsPerKg(preset.carbs_per_kg.toString());
    setFatPerKg(preset.fat_per_kg.toString());
  }, []);

  const toggleTrainingDay = useCallback((day: number) => {
    setTrainingDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day) 
        : [...prev, day].sort()
    );
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    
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
  }, [
    config, updateConfig, weight, goal, proteinPerKg, carbsPerKg, fatPerKg,
    trainingDays, supperEnabled, thresholdCarbsLow, thresholdProteinLow,
    thresholdCaloriesLow, thresholdCaloriesHigh, targetWeight, targetBodyFat,
    goalDeadline, autoAdjustDeficit
  ]);

  const handleRestartOnboarding = useCallback(async () => {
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
  }, [updateConfig, navigate]);

  const state: SettingsFormState = {
    weight,
    goal,
    proteinPerKg,
    carbsPerKg,
    fatPerKg,
    trainingDays,
    supperEnabled,
    targetWeight,
    targetBodyFat,
    goalDeadline,
    autoAdjustDeficit,
    deficitSliderValue,
    thresholdCarbsLow,
    thresholdProteinLow,
    thresholdCaloriesLow,
    thresholdCaloriesHigh,
    saving,
    saved,
    resettingOnboarding,
  };

  const actions: SettingsFormActions = {
    setWeight,
    setGoal,
    setProteinPerKg,
    setCarbsPerKg,
    setFatPerKg,
    setTrainingDays,
    setSupperEnabled,
    setTargetWeight,
    setTargetBodyFat,
    setGoalDeadline,
    setAutoAdjustDeficit,
    setDeficitSliderValue,
    setThresholdCarbsLow,
    setThresholdProteinLow,
    setThresholdCaloriesLow,
    setThresholdCaloriesHigh,
    handlePhaseChange,
    toggleTrainingDay,
    handleSave,
    handleRestartOnboarding,
  };

  return { state, actions };
}
