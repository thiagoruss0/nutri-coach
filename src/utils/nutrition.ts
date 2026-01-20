/**
 * Nutrition calculation utilities
 * Centralized functions for calorie and macro calculations
 */

/**
 * Calories per gram for each macronutrient
 */
export const CALORIES_PER_GRAM = {
  protein: 4,
  carbs: 4,
  fat: 9,
} as const;

/**
 * Calories per kilogram of body fat
 * Used for weight change calculations
 */
export const CALORIES_PER_KG_FAT = 7700;

/**
 * Calculate total calories from macronutrients
 * @param protein - grams of protein
 * @param carbs - grams of carbohydrates
 * @param fat - grams of fat
 * @returns total calories
 */
export const calculateCalories = (protein: number, carbs: number, fat: number): number => {
  return (protein * CALORIES_PER_GRAM.protein) + 
         (carbs * CALORIES_PER_GRAM.carbs) + 
         (fat * CALORIES_PER_GRAM.fat);
};

/**
 * Calculate calories from a single macro
 * @param grams - grams of the macronutrient
 * @param macro - type of macronutrient
 * @returns calories from that macro
 */
export const calculateMacroCalories = (
  grams: number, 
  macro: 'protein' | 'carbs' | 'fat'
): number => {
  return grams * CALORIES_PER_GRAM[macro];
};

/**
 * Calculate weekly weight change based on daily caloric deficit/surplus
 * @param dailyCaloriesDiff - daily caloric deficit (positive) or surplus (negative)
 * @returns expected weekly weight change in kg
 */
export const calculateWeeklyWeightChange = (dailyCaloriesDiff: number): number => {
  return (dailyCaloriesDiff * 7) / CALORIES_PER_KG_FAT;
};

/**
 * Safe division that returns fallback if divisor is zero or invalid
 * @param numerator - the numerator
 * @param denominator - the denominator
 * @param fallback - value to return if division is invalid (default: 0)
 * @returns result of division or fallback
 */
export const safeDivide = (
  numerator: number, 
  denominator: number, 
  fallback: number = 0
): number => {
  if (denominator === 0 || !isFinite(denominator)) return fallback;
  const result = numerator / denominator;
  return isFinite(result) ? result : fallback;
};

/**
 * Parse a value to number safely, returning fallback if invalid
 * @param value - value to parse
 * @param fallback - value to return if parsing fails (default: 0)
 * @returns parsed number or fallback
 */
export const safeNumber = (value: unknown, fallback: number = 0): number => {
  if (value === null || value === undefined || value === '') return fallback;
  const num = typeof value === 'number' ? value : parseFloat(String(value));
  return isNaN(num) || !isFinite(num) ? fallback : num;
};
