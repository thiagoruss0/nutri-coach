import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import { syncQueue } from '@/lib/syncQueue';
import { getErrorMessage } from '@/lib/errorUtils';
import { createLogger } from '@/utils/logger';

const log = createLogger('UserConfig');

export type Phase = 'CUT' | 'MANTER' | 'GANHO';

export interface UserConfiguration {
  id: string;
  user_id: string;
  current_weight: number;
  goal: Phase;
  protein_per_kg: number;
  carbs_per_kg: number;
  fat_per_kg: number;
  post_workout_protein_pct: number;
  post_workout_carbs_pct: number;
  post_workout_fat_pct: number;
  breakfast_protein_pct: number;
  breakfast_carbs_pct: number;
  breakfast_fat_pct: number;
  lunch_protein_pct: number;
  lunch_carbs_pct: number;
  lunch_fat_pct: number;
  snack_protein_pct: number;
  snack_carbs_pct: number;
  snack_fat_pct: number;
  dinner_protein_pct: number;
  dinner_carbs_pct: number;
  dinner_fat_pct: number;
  supper_protein_pct: number;
  supper_carbs_pct: number;
  supper_fat_pct: number;
  supper_enabled: boolean;
  training_days: number[];
  threshold_carbs_low: number;
  threshold_protein_low: number;
  threshold_calories_low: number;
  threshold_calories_high: number;
  target_weight: number | null;
  target_body_fat: number | null;
  goal_deadline: string | null;
  // TDEE-based fields
  tdee: number | null;
  activity_level: string;
  bmr_source: string | null;
  deficit_percentage: number;
  use_tdee_based_targets: boolean;
  // Personal data for precise TDEE
  gender: 'male' | 'female';
  age: number;
  height: number;
  // Onboarding
  onboarding_completed: boolean;
  // Weekly checkin auto-adjust
  auto_adjust_deficit: boolean;
  // Weight sync tracking
  weight_source: 'evolution' | 'bioimpedance' | 'manual' | null;
  weight_synced_at: string | null;
  // Phase tracking for adaptive metabolism alerts
  phase_started_at: string | null;
}

// Phase descriptions for UI display
export const PHASE_DESCRIPTIONS: Record<Phase, string> = {
  CUT: 'Déficit calórico para perda de gordura',
  MANTER: 'Manutenção e recomposição corporal',
  GANHO: 'Superávit calórico para ganho de massa'
};

// Ranges científicos para cada fase (valores revisados e confirmados)
export interface MacroRange {
  protein: { min: number; max: number; default: number }; // g/kg
  carbs_per_kg: { min: number; max: number; default: number }; // g/kg (modo manual)
  fat_per_kg: { min: number; max: number; default: number }; // g/kg (modo manual)
  fat_pct: { min: number; max: number; default: number }; // % das calorias totais (modo TDEE)
  fat_min_per_kg: number; // mínimo absoluto em g/kg para saúde hormonal
  carbs_min_per_kg: number; // mínimo de carbs para energia (especialmente CUT)
  deficit: { min: number; max: number; default: number }; // % (positivo = déficit, negativo = superávit)
}

export const MACRO_RANGES: Record<Phase, MacroRange> = {
  CUT: {
    protein: { min: 2.0, max: 2.5, default: 2.2 },
    carbs_per_kg: { min: 1.0, max: 3.0, default: 2.0 },
    fat_per_kg: { min: 0.5, max: 1.0, default: 0.7 },
    fat_pct: { min: 0.15, max: 0.25, default: 0.20 },
    fat_min_per_kg: 0.5,
    carbs_min_per_kg: 1.0,
    deficit: { min: 0.10, max: 0.30, default: 0.20 },
  },
  MANTER: {
    protein: { min: 1.6, max: 2.0, default: 1.8 },
    carbs_per_kg: { min: 3.0, max: 5.0, default: 4.0 },
    fat_per_kg: { min: 0.8, max: 1.2, default: 1.0 },
    fat_pct: { min: 0.25, max: 0.35, default: 0.30 },
    fat_min_per_kg: 0.5,
    carbs_min_per_kg: 0,
    deficit: { min: -0.05, max: 0.05, default: 0 },
  },
  GANHO: {
    protein: { min: 1.8, max: 2.2, default: 2.0 },
    carbs_per_kg: { min: 4.0, max: 6.0, default: 5.0 },
    fat_per_kg: { min: 0.8, max: 1.3, default: 1.0 },
    fat_pct: { min: 0.20, max: 0.30, default: 0.25 },
    fat_min_per_kg: 0.5,
    carbs_min_per_kg: 0,
    deficit: { min: -0.15, max: -0.05, default: -0.10 },
  },
};

// PHASE_PRESETS removed - now using MACRO_RANGES as single source of truth

const defaultConfig: Omit<UserConfiguration, 'id' | 'user_id'> = {
  current_weight: 70,
  goal: 'CUT',
  protein_per_kg: MACRO_RANGES.CUT.protein.default,
  carbs_per_kg: MACRO_RANGES.CUT.carbs_per_kg.default,
  fat_per_kg: MACRO_RANGES.CUT.fat_per_kg.default,
  post_workout_protein_pct: 0.30,
  post_workout_carbs_pct: 0.35,
  post_workout_fat_pct: 0.20,
  breakfast_protein_pct: 0.25,
  breakfast_carbs_pct: 0.25,
  breakfast_fat_pct: 0.30,
  lunch_protein_pct: 0.25,
  lunch_carbs_pct: 0.25,
  lunch_fat_pct: 0.30,
  snack_protein_pct: 0.10,
  snack_carbs_pct: 0.10,
  snack_fat_pct: 0.10,
  dinner_protein_pct: 0.10,
  dinner_carbs_pct: 0.05,
  dinner_fat_pct: 0.10,
  supper_protein_pct: 0.00,
  supper_carbs_pct: 0.00,
  supper_fat_pct: 0.00,
  supper_enabled: false,
  training_days: [1, 3, 5], // Monday, Wednesday, Friday
  threshold_carbs_low: 0.90,
  threshold_protein_low: 0.95,
  threshold_calories_low: 0.90,
  threshold_calories_high: 1.10,
  target_weight: null,
  target_body_fat: null,
  goal_deadline: null,
  // TDEE-based fields
  tdee: null,
  activity_level: 'moderate',
  bmr_source: null,
  deficit_percentage: 0.20,
  use_tdee_based_targets: false,
  // Personal data for precise TDEE
  gender: 'male',
  age: 30,
  height: 175,
  // Onboarding
  onboarding_completed: false,
  // Weekly checkin auto-adjust
  auto_adjust_deficit: false,
  // Weight sync tracking
  weight_source: null,
  weight_synced_at: null,
  // Phase tracking
  phase_started_at: null,
};

// Query key for user configuration - exported for invalidation from other hooks
export const USER_CONFIG_QUERY_KEY = 'user-configuration';

export function useUserConfiguration() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSaveStatus, setLastSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // Debounce timer ref
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Pending updates accumulator
  const pendingUpdatesRef = useRef<Partial<UserConfiguration>>({});

  // React Query for fetching config
  const { 
    data: config, 
    isLoading: loading, 
    error: queryError,
    refetch 
  } = useQuery({
    queryKey: [USER_CONFIG_QUERY_KEY, user?.id],
    queryFn: async (): Promise<UserConfiguration | null> => {
      if (!user) return null;

      const { data, error: fetchError } = await supabase
        .from('user_configurations')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (data) {
        return data as UserConfiguration;
      } else {
        // Create default config for new user
        const { data: newConfig, error: insertError } = await supabase
          .from('user_configurations')
          .insert({ user_id: user.id, ...defaultConfig })
          .select()
          .single();

        if (insertError) throw insertError;
        return newConfig as UserConfiguration;
      }
    },
    enabled: !!user?.id,
    staleTime: 30000, // 30 seconds
  });

  const error = queryError ? getErrorMessage(queryError) : null;

  const updateConfig = async (updates: Partial<UserConfiguration>): Promise<{ success: boolean; error?: string }> => {
    if (!user || !config) return { success: false, error: 'No user or config' };

    try {
      const { data, error: updateError } = await supabase
        .from('user_configurations')
        .update(updates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (updateError) throw updateError;
      
      // Update the React Query cache directly for immediate UI update
      queryClient.setQueryData([USER_CONFIG_QUERY_KEY, user.id], data as UserConfiguration);
      
      return { success: true };
    } catch (err: unknown) {
      const message = getErrorMessage(err);
      return { success: false, error: message };
    }
  };

  // Flush pending updates immediately (called on unmount or beforeunload)
  const flushPendingUpdates = useCallback(() => {
    if (Object.keys(pendingUpdatesRef.current).length === 0) return;
    
    // Cancel pending timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    
    // Enqueue immediately
    const updatesToSave = { ...pendingUpdatesRef.current };
    pendingUpdatesRef.current = {};
    
    if (user) {
      syncQueue.enqueue({
        type: 'update',
        table: 'user_configurations',
        data: updatesToSave,
        filter: { user_id: user.id },
        maxRetries: 5,
      });
      syncQueue.flushSync(); // Ensure saved to localStorage
    }
    
    setPendingCount(0);
  }, [user]);

  // Cleanup: clear debounce timer and flush pending updates when component unmounts
  useEffect(() => {
    return () => {
      // Clear debounce timer first to prevent race conditions
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      flushPendingUpdates();
    };
  }, [flushPendingUpdates]);

  // Prevent data loss on page close/refresh
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (Object.keys(pendingUpdatesRef.current).length > 0) {
        flushPendingUpdates();
        // Browser may show native confirmation dialog
        e.preventDefault();
        e.returnValue = '';
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [flushPendingUpdates]);

  // Debounced update for sliders - uses sync queue for offline support
  const updateConfigDebounced = useCallback((updates: Partial<UserConfiguration>) => {
    if (!user || !config) return;

    // Merge with pending updates
    pendingUpdatesRef.current = { ...pendingUpdatesRef.current, ...updates };
    
    // Count pending updates
    setPendingCount(Object.keys(pendingUpdatesRef.current).length);
    
    // Optimistically update React Query cache immediately
    queryClient.setQueryData([USER_CONFIG_QUERY_KEY, user.id], (prev: UserConfiguration | null | undefined) => 
      prev ? { ...prev, ...updates } : prev
    );
    
    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    // Set new debounce timer
    debounceTimerRef.current = setTimeout(async () => {
      const updatesToSave = { ...pendingUpdatesRef.current };
      pendingUpdatesRef.current = {};
      
      // Set syncing state
      setIsSyncing(true);
      setPendingCount(0);
      
      // Enqueue for sync with offline support
      syncQueue.enqueue({
        type: 'update',
        table: 'user_configurations',
        data: updatesToSave,
        filter: { user_id: user.id },
        maxRetries: 5,
      });
      
      // Optimistically set success (sync queue handles retries)
      setLastSaveStatus('success');
      setIsSyncing(false);
    }, 500);
  }, [user, config]);

  // Apply phase preset - uses MACRO_RANGES as single source of truth
  const applyPhasePreset = async (phase: Phase) => {
    const range = MACRO_RANGES[phase];
    
    // All values now come from MACRO_RANGES for consistency
    const updates: Partial<UserConfiguration> = {
      goal: phase,
      protein_per_kg: range.protein.default,
      carbs_per_kg: range.carbs_per_kg.default,
      fat_per_kg: range.fat_per_kg.default,
      deficit_percentage: range.deficit.default,
      // Track when phase started for adaptive metabolism alerts
      phase_started_at: new Date().toISOString(),
    };
    
    // Enable TDEE-based targets if TDEE is available
    if (config?.tdee) {
      updates.use_tdee_based_targets = true;
    }
    
    await updateConfig(updates);
  };

  // Check if today is a training day
  const isTrainingDay = (date: Date = new Date()) => {
    if (!config) return false;
    const dayOfWeek = date.getDay();
    return config.training_days.includes(dayOfWeek);
  };

  // Calculate daily macro targets (memoized)
  const dailyTargets = useMemo(() => {
    if (!config) return null;
    
    // TDEE-based calculation
    if (config.use_tdee_based_targets && config.tdee) {
      const targetCalories = config.tdee * (1 - config.deficit_percentage);
      const protein = config.current_weight * config.protein_per_kg;
      const fat = config.current_weight * config.fat_per_kg;
      const proteinCalories = protein * 4;
      const fatCalories = fat * 9;
      const carbsCalories = Math.max(0, targetCalories - proteinCalories - fatCalories);
      const carbs = carbsCalories / 4;
      
      return {
        protein,
        carbs,
        fat,
        calories: targetCalories,
      };
    }
    
    // Traditional macro-based calculation
    const protein = config.current_weight * config.protein_per_kg;
    const carbs = config.current_weight * config.carbs_per_kg;
    const fat = config.current_weight * config.fat_per_kg;
    const calories = (protein * 4) + (carbs * 4) + (fat * 9);
    
    return { protein, carbs, fat, calories };
  }, [
    config?.use_tdee_based_targets,
    config?.tdee,
    config?.deficit_percentage,
    config?.current_weight,
    config?.protein_per_kg,
    config?.carbs_per_kg,
    config?.fat_per_kg
  ]);

  // Calculate per-meal targets (memoized)
  const mealTargets = useMemo(() => {
    if (!config || !dailyTargets) return null;
    
    return {
      post_workout: {
        protein: dailyTargets.protein * config.post_workout_protein_pct,
        carbs: dailyTargets.carbs * config.post_workout_carbs_pct,
        fat: dailyTargets.fat * config.post_workout_fat_pct,
      },
      breakfast: {
        protein: dailyTargets.protein * config.breakfast_protein_pct,
        carbs: dailyTargets.carbs * config.breakfast_carbs_pct,
        fat: dailyTargets.fat * config.breakfast_fat_pct,
      },
      lunch: {
        protein: dailyTargets.protein * config.lunch_protein_pct,
        carbs: dailyTargets.carbs * config.lunch_carbs_pct,
        fat: dailyTargets.fat * config.lunch_fat_pct,
      },
      snack: {
        protein: dailyTargets.protein * config.snack_protein_pct,
        carbs: dailyTargets.carbs * config.snack_carbs_pct,
        fat: dailyTargets.fat * config.snack_fat_pct,
      },
      dinner: {
        protein: dailyTargets.protein * config.dinner_protein_pct,
        carbs: dailyTargets.carbs * config.dinner_carbs_pct,
        fat: dailyTargets.fat * config.dinner_fat_pct,
      },
      supper: config.supper_enabled ? {
        protein: dailyTargets.protein * config.supper_protein_pct,
        carbs: dailyTargets.carbs * config.supper_carbs_pct,
        fat: dailyTargets.fat * config.supper_fat_pct,
      } : null,
    };
  }, [dailyTargets, config]);

  // Get thresholds for alerts (memoized)
  const thresholds = useMemo(() => {
    if (!config) return null;
    
    return {
      carbsLow: config.threshold_carbs_low,
      proteinLow: config.threshold_protein_low,
      caloriesLow: config.threshold_calories_low,
      caloriesHigh: config.threshold_calories_high,
    };
  }, [
    config?.threshold_carbs_low,
    config?.threshold_protein_low,
    config?.threshold_calories_low,
    config?.threshold_calories_high
  ]);

  // Save TDEE and enable TDEE-based targets
  const saveTDEE = async (tdee: number, activityLevel: string, bmrSource: string, preserveDeficit: boolean = false) => {
    if (!config) return;
    
    const deficitByPhase: Record<Phase, number> = {
      CUT: 0.20,      // 20% deficit
      MANTER: 0,      // maintenance
      GANHO: -0.10,   // 10% surplus
    };
    
    await updateConfig({
      tdee,
      activity_level: activityLevel,
      bmr_source: bmrSource,
      // Only set default deficit if not preserving current value
      deficit_percentage: preserveDeficit ? config.deficit_percentage : deficitByPhase[config.goal],
      use_tdee_based_targets: true,
    });
  };

  // Update deficit percentage manually
  const updateDeficitPercentage = async (percentage: number) => {
    await updateConfig({
      deficit_percentage: percentage,
    });
  };

  // Disable TDEE-based targets and return to macro-based
  const disableTDEE = async () => {
    await updateConfig({
      use_tdee_based_targets: false,
    });
  };

  // Sync current weight from body_evolution - atomic update to prevent race conditions
  const syncCurrentWeight = async (
    newWeight: number, 
    recordDate: string,
    source: 'evolution' | 'bioimpedance' = 'evolution'
  ) => {
    if (!user || !config) return;
    
    // Convert recordDate to timestamp for precise comparison
    const recordTimestamp = new Date(recordDate).toISOString();
    const previousWeight = config.current_weight;
    
    // Skip if weight hasn't changed
    if (previousWeight === newWeight) return;
    
    try {
      log.log('syncCurrentWeight called:', { newWeight, recordDate: recordTimestamp, source, previousWeight });
      
      // Atomic update with timestamp condition - prevents race conditions
      // Only updates if: weight_synced_at is NULL OR recordTimestamp is newer
      const { data, error: syncError } = await supabase
        .from('user_configurations')
        .update({
          current_weight: newWeight,
          weight_source: source,
          weight_synced_at: recordTimestamp,
        })
        .eq('user_id', user.id)
        .or(`weight_synced_at.is.null,weight_synced_at.lt.${recordTimestamp}`)
        .select()
        .maybeSingle();

      if (syncError) {
        log.error('syncCurrentWeight error:', syncError);
        throw syncError;
      }

      // If no rows were updated, a more recent record already exists
      if (!data) {
        log.log('syncCurrentWeight skipped: more recent weight already synced');
        return;
      }

      log.log('syncCurrentWeight success:', { updatedWeight: data.current_weight });

      // Update React Query cache for all instances to sync
      queryClient.setQueryData([USER_CONFIG_QUERY_KEY, user.id], data as UserConfiguration);
      
      // Also invalidate to ensure fresh data on next access
      queryClient.invalidateQueries({ queryKey: [USER_CONFIG_QUERY_KEY] });
      
      // Show toast notification
      const sourceLabel = source === 'evolution' ? 'Evolução' : 'Bioimpedância';
      toast.success(`Peso atualizado de ${sourceLabel}`, {
        description: `${previousWeight} kg → ${newWeight} kg`,
      });
    } catch (err: unknown) {
      log.error('syncCurrentWeight failed:', err);
      toast.error('Erro ao sincronizar peso', {
        description: 'Tente novamente mais tarde',
      });
    }
  };

  // Force sync current weight (bypasses timestamp check)
  const forceSyncWeight = async (
    newWeight: number, 
    recordDate: string,
    source: 'evolution' | 'bioimpedance' = 'evolution'
  ) => {
    if (!user) return;
    
    const recordTimestamp = new Date(recordDate).toISOString();
    const previousWeight = config?.current_weight;
    
    try {
      log.log('forceSyncWeight called:', { newWeight, recordDate: recordTimestamp, source });
      
      // Forced update - bypasses timestamp check
      const { data, error: syncError } = await supabase
        .from('user_configurations')
        .update({
          current_weight: newWeight,
          weight_source: source,
          weight_synced_at: recordTimestamp,
        })
        .eq('user_id', user.id)
        .select()
        .single();

      if (syncError) throw syncError;

      log.log('forceSyncWeight success:', { updatedWeight: data.current_weight });

      // Update cache
      queryClient.setQueryData([USER_CONFIG_QUERY_KEY, user.id], data as UserConfiguration);
      queryClient.invalidateQueries({ queryKey: [USER_CONFIG_QUERY_KEY] });
      
      toast.success('Peso sincronizado manualmente', {
        description: previousWeight 
          ? `${previousWeight} kg → ${newWeight} kg`
          : `Atualizado para ${newWeight} kg`,
      });
      
      return data;
    } catch (err) {
      log.error('forceSyncWeight failed:', err);
      toast.error('Erro ao sincronizar peso');
      throw err;
    }
  };

  return {
    config: config ?? null, 
    loading, 
    error,
    isSyncing,
    pendingCount,
    lastSaveStatus,
    updateConfig,
    updateConfigDebounced,
    applyPhasePreset,
    isTrainingDay,
    dailyTargets, 
    mealTargets, 
    thresholds,
    saveTDEE,
    disableTDEE,
    updateDeficitPercentage,
    syncCurrentWeight,
    forceSyncWeight,
    refetch 
  };
}
