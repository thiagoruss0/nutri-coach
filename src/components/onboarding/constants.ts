// Validation constants
export const VALIDATION_RANGES = {
  age: { min: 13, max: 100 },
  height: { min: 100, max: 250 },
  weight: { min: 30, max: 300 },
  targetWeight: { min: 30, max: 300 },
  targetBodyFat: { min: 3, max: 50 },
} as const;

export const TOTAL_STEPS = 5;
