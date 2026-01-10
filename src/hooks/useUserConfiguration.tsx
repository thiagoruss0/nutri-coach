import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface UserConfiguration {
  id: string;
  user_id: string;
  current_weight: number;
  goal: 'CUT' | 'GANHO';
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
}

const defaultConfig: Omit<UserConfiguration, 'id' | 'user_id'> = {
  current_weight: 70,
  goal: 'CUT',
  protein_per_kg: 2.0,
  carbs_per_kg: 3.0,
  fat_per_kg: 0.8,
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
};

export function useUserConfiguration() {
  const { user } = useAuth();
  const [config, setConfig] = useState<UserConfiguration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setConfig(null);
      setLoading(false);
      return;
    }

    fetchConfig();
  }, [user]);

  const fetchConfig = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_configurations')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setConfig(data as UserConfiguration);
      } else {
        // Create default config for new user
        const { data: newConfig, error: insertError } = await supabase
          .from('user_configurations')
          .insert({ user_id: user.id, ...defaultConfig })
          .select()
          .single();

        if (insertError) throw insertError;
        setConfig(newConfig as UserConfiguration);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateConfig = async (updates: Partial<UserConfiguration>) => {
    if (!user || !config) return;

    try {
      const { data, error } = await supabase
        .from('user_configurations')
        .update(updates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      setConfig(data as UserConfiguration);
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Calculate daily macro targets
  const dailyTargets = config ? {
    protein: config.current_weight * config.protein_per_kg,
    carbs: config.current_weight * config.carbs_per_kg,
    fat: config.current_weight * config.fat_per_kg,
    calories: (config.current_weight * config.protein_per_kg * 4) +
              (config.current_weight * config.carbs_per_kg * 4) +
              (config.current_weight * config.fat_per_kg * 9),
  } : null;

  // Calculate per-meal targets
  const mealTargets = config && dailyTargets ? {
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
  } : null;

  return { config, loading, error, updateConfig, dailyTargets, mealTargets, refetch: fetchConfig };
}
