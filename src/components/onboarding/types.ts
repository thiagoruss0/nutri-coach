import { Phase } from '@/hooks/useUserConfiguration';

// Type-safe validation field names
export type ValidationField = 'age' | 'height' | 'weight' | 'targetWeight' | 'targetBodyFat' | 'goalDeadline';

export interface ValidationErrors {
  age?: string;
  height?: string;
  weight?: string;
  targetWeight?: string;
  targetBodyFat?: string;
  goalDeadline?: string;
}

export interface OnboardingState {
  step: number;
  gender: 'male' | 'female';
  age: string;
  height: string;
  weight: string;
  goal: Phase;
  activityLevel: string;
  deficitPercentage: number;
  targetWeight: string;
  targetBodyFat: string;
  goalDeadline: string;
  errors: ValidationErrors;
  saving: boolean;
}

export interface DeadlineFeasibility {
  feasible: boolean;
  weeksUntilDeadline: number;
  estimatedWeeks: number;
  weeksDifference: number;
  status: 'on_track' | 'tight' | 'insufficient';
}
