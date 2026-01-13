import { useMemo } from 'react';
import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';
import { SettingsComputedValues } from '../types';

interface UseSettingsCalculationsProps {
  config: UserConfiguration | null;
  weight: string;
  proteinPerKg: string;
  carbsPerKg: string;
  fatPerKg: string;
  targetWeight: string;
  goal: Phase;
}

export function useSettingsCalculations({
  config,
  weight,
  proteinPerKg,
  carbsPerKg,
  fatPerKg,
  targetWeight,
  goal,
}: UseSettingsCalculationsProps): SettingsComputedValues {
  
  const suggestedPhase = useMemo((): Phase | null => {
    if (!targetWeight || !weight) return null;
    
    const target = parseFloat(targetWeight);
    const current = parseFloat(weight);
    const diff = target - current;
    
    if (isNaN(diff)) return null;
    
    // Tolerância de 200g - variação normal do corpo
    const WEIGHT_TOLERANCE = 0.2;
    
    if (diff <= -WEIGHT_TOLERANCE) return 'CUT';
    if (diff >= WEIGHT_TOLERANCE) return 'GANHO';
    return 'MANTER';
  }, [targetWeight, weight]);

  const calculatedTdeeCarbs = useMemo(() => {
    if (!config?.use_tdee_based_targets || !config?.tdee) return 0;
    
    const w = parseFloat(weight) || config.current_weight;
    const targetCalories = config.tdee * (1 - (config.deficit_percentage || 0));
    const protein = w * (parseFloat(proteinPerKg) || config.protein_per_kg);
    const fat = w * (parseFloat(fatPerKg) || config.fat_per_kg);
    const carbsCalories = Math.max(0, targetCalories - (protein * 4) - (fat * 9));
    
    return carbsCalories / 4;
  }, [config, weight, proteinPerKg, fatPerKg]);

  const dailyCalories = useMemo(() => {
    if (!config) return 0;
    
    if (config.use_tdee_based_targets && config.tdee) {
      return config.tdee * (1 - (config.deficit_percentage || 0));
    }
    
    const w = parseFloat(weight) || config.current_weight || 0;
    const p = parseFloat(proteinPerKg) || config.protein_per_kg || 0;
    const c = parseFloat(carbsPerKg) || config.carbs_per_kg || 0;
    const f = parseFloat(fatPerKg) || config.fat_per_kg || 0;
    
    return (w * p * 4) + (w * c * 4) + (w * f * 9);
  }, [config, weight, proteinPerKg, carbsPerKg, fatPerKg]);

  return { suggestedPhase, calculatedTdeeCarbs, dailyCalories };
}
