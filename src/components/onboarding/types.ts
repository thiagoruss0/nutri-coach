import { Phase } from '@/hooks/useUserConfiguration';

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
