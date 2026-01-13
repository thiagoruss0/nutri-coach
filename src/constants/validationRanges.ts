// Centralized validation ranges for body metrics
// Used by onboarding, settings, and body report validation

export const BODY_VALIDATION_RANGES = {
  // Personal data
  age: { min: 13, max: 100 },
  height: { min: 100, max: 250 },
  
  // Weight
  weight: { min: 30, max: 300 },
  targetWeight: { min: 30, max: 300 },
  
  // Body composition percentages
  bodyFatPercentage: { min: 3, max: 60 },
  targetBodyFat: { min: 3, max: 50 },
  bodyWater: { min: 20, max: 80 },
  
  // Muscle mass (kg)
  skeletalMuscleMass: { min: 10, max: 80 },
  muscleMass: { min: 20, max: 100 },
  
  // Other body metrics
  proteinMass: { min: 5, max: 30 },
  mineralMass: { min: 1, max: 10 },
  bmi: { min: 12, max: 50 },
  bmr: { min: 800, max: 4000 },
  visceralFatLevel: { min: 1, max: 30 },
  inbodyScore: { min: 0, max: 100 },
} as const;

// Type for accessing range keys
export type BodyValidationRangeKey = keyof typeof BODY_VALIDATION_RANGES;

// Helper to get range with unit and label for body report validation
export interface ValidationRangeWithMeta {
  min: number;
  max: number;
  unit: string;
  label: string;
}

export const BODY_REPORT_FIELD_META: Record<string, ValidationRangeWithMeta> = {
  weight: { ...BODY_VALIDATION_RANGES.weight, unit: 'kg', label: 'Peso' },
  body_fat_percentage: { ...BODY_VALIDATION_RANGES.bodyFatPercentage, unit: '%', label: 'Gordura Corporal' },
  skeletal_muscle_mass: { ...BODY_VALIDATION_RANGES.skeletalMuscleMass, unit: 'kg', label: 'Massa Muscular Esquelética' },
  muscle_mass: { ...BODY_VALIDATION_RANGES.muscleMass, unit: 'kg', label: 'Massa Magra Total' },
  body_water: { ...BODY_VALIDATION_RANGES.bodyWater, unit: 'L', label: 'Água Corporal' },
  protein_mass: { ...BODY_VALIDATION_RANGES.proteinMass, unit: 'kg', label: 'Proteína' },
  mineral_mass: { ...BODY_VALIDATION_RANGES.mineralMass, unit: 'kg', label: 'Minerais' },
  bmi: { ...BODY_VALIDATION_RANGES.bmi, unit: 'kg/m²', label: 'IMC' },
  bmr: { ...BODY_VALIDATION_RANGES.bmr, unit: 'kcal', label: 'Taxa Metabólica Basal' },
  visceral_fat_level: { ...BODY_VALIDATION_RANGES.visceralFatLevel, unit: '', label: 'Nível Gordura Visceral' },
  inbody_score: { ...BODY_VALIDATION_RANGES.inbodyScore, unit: '', label: 'Pontuação' },
};

// Total steps for onboarding wizard
export const ONBOARDING_TOTAL_STEPS = 5;
