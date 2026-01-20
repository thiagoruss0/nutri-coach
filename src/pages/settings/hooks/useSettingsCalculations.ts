import { useMemo } from 'react';
import { Phase, UserConfiguration, MACRO_RANGES } from '@/hooks/useUserConfiguration';
import { SettingsComputedValues, MacroFeasibility } from '../types';
import { safeParseFloat } from '@/lib/utils';
import { CALORIES_PER_GRAM, calculateMacroCalories } from '@/utils/nutrition';

interface UseSettingsCalculationsProps {
  config: UserConfiguration | null;
  weight: string;
  proteinPerKg: string;
  carbsPerKg: string;
  fatPerKg: string;
  targetWeight: string;
  goal: Phase;
}
function validateMacroFeasibility(
  targetCalories: number,
  proteinPerKg: number,
  fatPerKg: number,
  weight: number,
  goal: Phase
): MacroFeasibility {
  const proteinCals = calculateMacroCalories(weight * proteinPerKg, 'protein');
  const fatCals = calculateMacroCalories(weight * fatPerKg, 'fat');
  const remainingCals = targetCalories - proteinCals - fatCals;
  const carbsGrams = remainingCals / CALORIES_PER_GRAM.carbs;
  const carbsPerKgCalc = carbsGrams / weight;
  
  const minCarbs = MACRO_RANGES[goal].carbs_min_per_kg;
  
  // Calculate the minimum calories needed for carbs
  const minCarbsCals = weight * minCarbs * 4;
  const availableForProteinFat = targetCalories - minCarbsCals;
  
  // Max protein given current fat
  const maxProteinCals = availableForProteinFat - fatCals;
  const maxProteinPerKg = Math.min(
    MACRO_RANGES[goal].protein.max,
    Math.max(MACRO_RANGES[goal].protein.min, maxProteinCals / 4 / weight)
  );
  
  // Max fat % given current protein
  const maxFatCals = availableForProteinFat - proteinCals;
  const maxFatPct = Math.min(
    MACRO_RANGES[goal].fat_pct.max * 100,
    Math.max(MACRO_RANGES[goal].fat_pct.min * 100, (maxFatCals / targetCalories) * 100)
  );
  
  if (carbsPerKgCalc < minCarbs) {
    return {
      valid: false,
      carbsPerKg: carbsPerKgCalc,
      maxProteinPerKg,
      maxFatPct,
      message: `Carbs em ${carbsPerKgCalc.toFixed(1)}g/kg, abaixo do mínimo de ${minCarbs}g/kg`
    };
  }
  
  return { valid: true, carbsPerKg: carbsPerKgCalc, maxProteinPerKg, maxFatPct };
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
    
    const target = safeParseFloat(targetWeight, 0);
    const current = safeParseFloat(weight, 0);
    
    if (target <= 0 || current <= 0) return null;
    
    const diff = target - current;
    
    // Tolerância de 200g - variação normal do corpo
    const WEIGHT_TOLERANCE = 0.2;
    
    if (diff <= -WEIGHT_TOLERANCE) return 'CUT';
    if (diff >= WEIGHT_TOLERANCE) return 'GANHO';
    return 'MANTER';
  }, [targetWeight, weight]);

  const calculatedTdeeCarbs = useMemo(() => {
    if (!config?.use_tdee_based_targets || !config?.tdee) return 0;
    
    const w = safeParseFloat(weight, config.current_weight);
    const targetCalories = config.tdee * (1 - (config.deficit_percentage || 0));
    const protein = w * safeParseFloat(proteinPerKg, config.protein_per_kg);
    const fat = w * safeParseFloat(fatPerKg, config.fat_per_kg);
    const carbsCalories = Math.max(0, targetCalories - (protein * 4) - (fat * 9));
    
    return carbsCalories / 4;
  }, [config, weight, proteinPerKg, fatPerKg]);

  const dailyCalories = useMemo(() => {
    if (!config) return 0;
    
    if (config.use_tdee_based_targets && config.tdee) {
      return config.tdee * (1 - (config.deficit_percentage || 0));
    }
    
    const w = safeParseFloat(weight, config.current_weight || 0);
    const p = safeParseFloat(proteinPerKg, config.protein_per_kg || 0);
    const c = safeParseFloat(carbsPerKg, config.carbs_per_kg || 0);
    const f = safeParseFloat(fatPerKg, config.fat_per_kg || 0);
    
    return (w * p * 4) + (w * c * 4) + (w * f * 9);
  }, [config, weight, proteinPerKg, carbsPerKg, fatPerKg]);

  const macroFeasibility = useMemo((): MacroFeasibility | null => {
    if (!config?.use_tdee_based_targets || !config?.tdee) return null;
    
    const targetCalories = config.tdee * (1 - (config.deficit_percentage || 0));
    const w = safeParseFloat(weight, config.current_weight);
    const p = safeParseFloat(proteinPerKg, config.protein_per_kg);
    const f = safeParseFloat(fatPerKg, config.fat_per_kg);
    
    return validateMacroFeasibility(targetCalories, p, f, w, goal);
  }, [config, weight, proteinPerKg, fatPerKg, goal]);

  return { suggestedPhase, calculatedTdeeCarbs, dailyCalories, macroFeasibility };
}
