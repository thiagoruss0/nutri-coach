import { z } from 'zod';

export const settingsFormSchema = z.object({
  // Basic info
  weight: z.string().min(1, 'Peso é obrigatório'),
  goal: z.enum(['CUT', 'MANTER', 'GANHO']),
  
  // Macros per kg
  proteinPerKg: z.string().min(1, 'Proteína é obrigatória'),
  carbsPerKg: z.string().min(1, 'Carboidratos é obrigatório'),
  fatPerKg: z.string().min(1, 'Gordura é obrigatória'),
  
  // Training
  trainingDays: z.array(z.number().min(0).max(6)),
  
  // Meal settings
  supperEnabled: z.boolean(),
  
  // Goals (optional)
  targetWeight: z.string(),
  targetBodyFat: z.string(),
  goalDeadline: z.string(),
  autoAdjustDeficit: z.boolean(),
  deficitSliderValue: z.number().min(0).max(50),
  
  // Thresholds
  thresholdCarbsLow: z.string(),
  thresholdProteinLow: z.string(),
  thresholdCaloriesLow: z.string(),
  thresholdCaloriesHigh: z.string(),
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export const defaultFormValues: SettingsFormValues = {
  weight: '70',
  goal: 'CUT',
  proteinPerKg: '2.0',
  carbsPerKg: '3.0',
  fatPerKg: '0.8',
  trainingDays: [1, 3, 5],
  supperEnabled: false,
  targetWeight: '',
  targetBodyFat: '',
  goalDeadline: '',
  autoAdjustDeficit: false,
  deficitSliderValue: 20,
  thresholdCarbsLow: '0.90',
  thresholdProteinLow: '0.95',
  thresholdCaloriesLow: '0.90',
  thresholdCaloriesHigh: '1.10',
};
