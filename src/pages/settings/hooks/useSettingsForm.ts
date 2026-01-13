import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Phase, PHASE_PRESETS, UserConfiguration } from '@/hooks/useUserConfiguration';
import { SettingsFormState, SettingsFormActions } from '../types';
import { settingsFormSchema, SettingsFormValues, defaultFormValues } from '../schema';
import { useTimeout } from '@/hooks/useTimeout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface UseSettingsFormProps {
  config: UserConfiguration | null;
  updateConfig: (updates: Partial<UserConfiguration>) => Promise<{ success: boolean; error?: string }>;
  applyPhasePreset: (phase: Phase) => Promise<void>;
}

function configToFormValues(config: UserConfiguration): SettingsFormValues {
  const displayDeficit = config.deficit_percentage < 0 
    ? Math.abs(config.deficit_percentage * 100) 
    : config.deficit_percentage * 100;

  return {
    weight: config.current_weight.toString(),
    goal: config.goal,
    proteinPerKg: config.protein_per_kg.toString(),
    carbsPerKg: config.carbs_per_kg.toString(),
    fatPerKg: config.fat_per_kg.toString(),
    trainingDays: config.training_days || [1, 3, 5],
    supperEnabled: config.supper_enabled || false,
    targetWeight: config.target_weight?.toString() || '',
    targetBodyFat: config.target_body_fat?.toString() || '',
    goalDeadline: config.goal_deadline || '',
    autoAdjustDeficit: config.auto_adjust_deficit || false,
    deficitSliderValue: displayDeficit,
    thresholdCarbsLow: config.threshold_carbs_low?.toString() || '0.90',
    thresholdProteinLow: config.threshold_protein_low?.toString() || '0.95',
    thresholdCaloriesLow: config.threshold_calories_low?.toString() || '0.90',
    thresholdCaloriesHigh: config.threshold_calories_high?.toString() || '1.10',
  };
}

export function useSettingsForm({ config, updateConfig, applyPhasePreset }: UseSettingsFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const configIdRef = useRef<string | null>(null);
  
  // React Hook Form setup
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: defaultFormValues,
    mode: 'onChange',
  });

  const { watch, setValue, reset, getValues } = form;
  
  // UI states (not part of form data)
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resettingOnboarding, setResettingOnboarding] = useState(false);

  // Sync form with config when config changes
  useEffect(() => {
    if (config && config.id !== configIdRef.current) {
      configIdRef.current = config.id;
      reset(configToFormValues(config));
    }
  }, [config, reset]);

  // Watch all form values for the state object
  const formValues = watch();

  // Actions that wrap setValue for compatibility
  const setWeight = useCallback((value: string) => setValue('weight', value), [setValue]);
  const setGoal = useCallback((value: Phase) => setValue('goal', value), [setValue]);
  const setProteinPerKg = useCallback((value: string) => setValue('proteinPerKg', value), [setValue]);
  const setCarbsPerKg = useCallback((value: string) => setValue('carbsPerKg', value), [setValue]);
  const setFatPerKg = useCallback((value: string) => setValue('fatPerKg', value), [setValue]);
  const setSupperEnabled = useCallback((value: boolean) => setValue('supperEnabled', value), [setValue]);
  const setTargetWeight = useCallback((value: string) => setValue('targetWeight', value), [setValue]);
  const setTargetBodyFat = useCallback((value: string) => setValue('targetBodyFat', value), [setValue]);
  const setGoalDeadline = useCallback((value: string) => setValue('goalDeadline', value), [setValue]);
  const setAutoAdjustDeficit = useCallback((value: boolean) => setValue('autoAdjustDeficit', value), [setValue]);
  const setDeficitSliderValue = useCallback((value: number) => setValue('deficitSliderValue', value), [setValue]);
  const setThresholdCarbsLow = useCallback((value: string) => setValue('thresholdCarbsLow', value), [setValue]);
  const setThresholdProteinLow = useCallback((value: string) => setValue('thresholdProteinLow', value), [setValue]);
  const setThresholdCaloriesLow = useCallback((value: string) => setValue('thresholdCaloriesLow', value), [setValue]);
  const setThresholdCaloriesHigh = useCallback((value: string) => setValue('thresholdCaloriesHigh', value), [setValue]);
  
  // Training days requires special handling for the dispatch pattern
  const setTrainingDays = useCallback((valueOrUpdater: number[] | ((prev: number[]) => number[])) => {
    const currentDays = getValues('trainingDays');
    const newDays = typeof valueOrUpdater === 'function' 
      ? valueOrUpdater(currentDays)
      : valueOrUpdater;
    setValue('trainingDays', newDays);
  }, [setValue, getValues]);

  const handlePhaseChange = useCallback((newPhase: Phase) => {
    setValue('goal', newPhase);
    const preset = PHASE_PRESETS[newPhase];
    setValue('proteinPerKg', preset.protein_per_kg.toString());
    setValue('carbsPerKg', preset.carbs_per_kg.toString());
    setValue('fatPerKg', preset.fat_per_kg.toString());
  }, [setValue]);

  const toggleTrainingDay = useCallback((day: number) => {
    const currentDays = getValues('trainingDays');
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day].sort();
    setValue('trainingDays', newDays);
  }, [setValue, getValues]);

  const handleSave = useCallback(async () => {
    const values = getValues();
    setSaving(true);
    
    const newWeight = parseFloat(values.weight) || 70;
    const weightChanged = newWeight !== config?.current_weight;
    
    // Se o peso mudou, também registrar na body_evolution para sincronização bidirecional
    if (weightChanged && user) {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      await supabase
        .from('body_evolution')
        .upsert(
          {
            user_id: user.id,
            date: today,
            weight: newWeight,
          },
          { onConflict: 'user_id,date' }
        );
    }
    
    const result = await updateConfig({
      current_weight: newWeight,
      goal: values.goal,
      protein_per_kg: parseFloat(values.proteinPerKg) || 2.0,
      carbs_per_kg: parseFloat(values.carbsPerKg) || 3.0,
      fat_per_kg: parseFloat(values.fatPerKg) || 0.8,
      training_days: values.trainingDays,
      supper_enabled: values.supperEnabled,
      threshold_carbs_low: parseFloat(values.thresholdCarbsLow) || 0.90,
      threshold_protein_low: parseFloat(values.thresholdProteinLow) || 0.95,
      threshold_calories_low: parseFloat(values.thresholdCaloriesLow) || 0.90,
      threshold_calories_high: parseFloat(values.thresholdCaloriesHigh) || 1.10,
      target_weight: values.targetWeight ? parseFloat(values.targetWeight) : null,
      target_body_fat: values.targetBodyFat ? parseFloat(values.targetBodyFat) : null,
      goal_deadline: values.goalDeadline || null,
      auto_adjust_deficit: values.autoAdjustDeficit,
      ...(weightChanged && {
        weight_source: 'manual' as const,
        weight_synced_at: new Date().toISOString()
      })
    });
    
    setSaving(false);
    
    if (result.success) {
      setSaved(true);
      // Invalidar queries para sincronizar em todos os componentes
      queryClient.invalidateQueries({ queryKey: ['user-configuration'] });
      // Invalidar queries de peso para atualizar o Dashboard
      queryClient.invalidateQueries({ queryKey: ['weight-today'] });
      queryClient.invalidateQueries({ queryKey: ['weight-last'] });
      queryClient.invalidateQueries({ queryKey: ['weight-last-7-days'] });
      queryClient.invalidateQueries({ queryKey: ['body-evolution'] });
      toast.success('Configurações salvas com sucesso!');
    } else {
      toast.error(`Erro ao salvar: ${result.error || 'Tente novamente'}`);
    }
  }, [config, updateConfig, getValues, queryClient, user]);

  // Auto-hide saved indicator after 2 seconds
  useTimeout(() => setSaved(false), saved ? 2000 : null);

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

  // Build state object from form values + UI state
  const state: SettingsFormState = {
    weight: formValues.weight,
    goal: formValues.goal,
    proteinPerKg: formValues.proteinPerKg,
    carbsPerKg: formValues.carbsPerKg,
    fatPerKg: formValues.fatPerKg,
    trainingDays: formValues.trainingDays,
    supperEnabled: formValues.supperEnabled,
    targetWeight: formValues.targetWeight,
    targetBodyFat: formValues.targetBodyFat,
    goalDeadline: formValues.goalDeadline,
    autoAdjustDeficit: formValues.autoAdjustDeficit,
    deficitSliderValue: formValues.deficitSliderValue,
    thresholdCarbsLow: formValues.thresholdCarbsLow,
    thresholdProteinLow: formValues.thresholdProteinLow,
    thresholdCaloriesLow: formValues.thresholdCaloriesLow,
    thresholdCaloriesHigh: formValues.thresholdCaloriesHigh,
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

  return { state, actions, form };
}
