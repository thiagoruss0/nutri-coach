export interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  correctedData: ExtractedData;
}

import { BODY_REPORT_FIELD_META, type ValidationRangeWithMeta } from '@/constants/validationRanges';

// Use centralized validation ranges
const VALIDATION_RANGES: Record<string, ValidationRangeWithMeta> = BODY_REPORT_FIELD_META;

// Type-safe field names for ExtractedData numeric fields
type NumericExtractedField = Exclude<keyof ExtractedData, 'report_source' | 'date'>;

function setExtractedField(
  data: ExtractedData,
  field: NumericExtractedField,
  value: number | null
): void {
  // Type-safe assignment using Record approach
  (data as Record<NumericExtractedField, number | null>)[field] = value;
}

export function validateExtractedData(data: ExtractedData): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const correctedData = { ...data };

  // Validate each numeric field
  for (const [field, range] of Object.entries(VALIDATION_RANGES)) {
    const typedField = field as NumericExtractedField;
    const value = data[typedField] as number | null;
    
    if (value === null || value === undefined) continue;

    // Auto-correct common OCR errors
    let correctedValue = value;

    // If body_fat_percentage > 100, likely a decimal error (e.g., 183 -> 18.3)
    if (field === 'body_fat_percentage' && value > 100) {
      correctedValue = value / 10;
      warnings.push(`${range.label}: ${value}% corrigido para ${correctedValue}%`);
    }

    // If inbody_score > 100, try to correct
    if (field === 'inbody_score' && value > 100) {
      correctedValue = Math.min(value, 100);
      warnings.push(`${range.label}: limitado a 100`);
    }

    // Check if value is within valid range
    if (correctedValue < range.min) {
      if (correctedValue < range.min * 0.5) {
        // Value is way too low - likely invalid
        errors.push(`${range.label}: ${correctedValue}${range.unit} está muito abaixo do esperado (mín: ${range.min}${range.unit})`);
        setExtractedField(correctedData, typedField, null);
      } else {
        // Value is suspicious but possible
        warnings.push(`${range.label}: ${correctedValue}${range.unit} está abaixo do usual (mín esperado: ${range.min}${range.unit})`);
        setExtractedField(correctedData, typedField, correctedValue);
      }
    } else if (correctedValue > range.max) {
      if (correctedValue > range.max * 1.5) {
        // Value is way too high - likely invalid
        errors.push(`${range.label}: ${correctedValue}${range.unit} está muito acima do esperado (máx: ${range.max}${range.unit})`);
        setExtractedField(correctedData, typedField, null);
      } else {
        // Value is suspicious but possible
        warnings.push(`${range.label}: ${correctedValue}${range.unit} está acima do usual (máx esperado: ${range.max}${range.unit})`);
        setExtractedField(correctedData, typedField, correctedValue);
      }
    } else {
      // Value is within range, apply any corrections
      setExtractedField(correctedData, typedField, correctedValue);
    }
  }

  // Cross-validate: muscle_mass should be greater than skeletal_muscle_mass
  if (correctedData.muscle_mass && correctedData.skeletal_muscle_mass) {
    if (correctedData.skeletal_muscle_mass > correctedData.muscle_mass) {
      warnings.push('Massa muscular esquelética maior que massa magra total - verifique os valores');
    }
  }

  // Cross-validate: weight should be roughly = muscle_mass + body_fat + body_water (simplified)
  if (correctedData.weight && correctedData.body_fat_percentage) {
    const fatMass = correctedData.weight * (correctedData.body_fat_percentage / 100);
    const leanMass = correctedData.weight - fatMass;
    
    if (correctedData.muscle_mass && Math.abs(correctedData.muscle_mass - leanMass) > leanMass * 0.3) {
      warnings.push('Valores de massa magra inconsistentes com peso e gordura corporal');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    correctedData,
  };
}

export function getValidationRanges() {
  return VALIDATION_RANGES;
}
