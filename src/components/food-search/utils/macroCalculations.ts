import { Food } from '@/hooks/useFoods';

export interface CalculatedMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Calcula gramas efetivas baseado no modo de input
 */
export const calculateEffectiveGrams = (
  food: Food | null,
  inputMode: 'grams' | 'units',
  grams: number,
  units: number
): number => {
  if (!food) return 0;
  return inputMode === 'units' ? units * food.serving_size : grams;
};

/**
 * Calcula macros baseado nas gramas efetivas
 */
export const calculateMacros = (
  food: Food | null,
  effectiveGrams: number
): CalculatedMacros | null => {
  if (!food) return null;
  
  const multiplier = effectiveGrams / food.serving_size;
  
  return {
    calories: Math.round(food.calories * multiplier),
    protein: Math.round(food.protein_grams * multiplier * 10) / 10,
    carbs: Math.round(food.carbs_grams * multiplier * 10) / 10,
    fat: Math.round(food.fat_grams * multiplier * 10) / 10,
  };
};
