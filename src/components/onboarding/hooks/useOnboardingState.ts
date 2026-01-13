import { useState, useCallback } from 'react';
import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';
import { OnboardingState, ValidationErrors } from '../types';
import { VALIDATION_RANGES } from '../constants';

const initialErrors: ValidationErrors = {};

export function useOnboardingState(config: UserConfiguration | null) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  
  // Form state - Personal data
  const [gender, setGender] = useState<'male' | 'female'>(
    (config?.gender as 'male' | 'female') || 'male'
  );
  const [age, setAge] = useState(config?.age?.toString() || '30');
  const [height, setHeight] = useState(config?.height?.toString() || '175');
  const [weight, setWeight] = useState(config?.current_weight?.toString() || '70');
  const [goal, setGoal] = useState<Phase>((config?.goal as Phase) || 'CUT');
  const [activityLevel, setActivityLevel] = useState(config?.activity_level || 'moderate');
  const [deficitPercentage, setDeficitPercentage] = useState(20);
  const [targetWeight, setTargetWeight] = useState(config?.target_weight?.toString() || '');
  const [targetBodyFat, setTargetBodyFat] = useState(config?.target_body_fat?.toString() || '');
  const [goalDeadline, setGoalDeadline] = useState(config?.goal_deadline || '');
  const [errors, setErrors] = useState<ValidationErrors>(initialErrors);

  const clearError = useCallback((field: keyof ValidationErrors) => {
    setErrors(prev => ({ ...prev, [field]: undefined }));
  }, []);

  const getSuggestedDeficit = useCallback((selectedGoal: Phase) => {
    switch (selectedGoal) {
      case 'CUT': return 20;
      case 'MANTER': return 0;
      case 'GANHO': return 10;
      default: return 20;
    }
  }, []);

  const handleGoalChange = useCallback((newGoal: Phase) => {
    setGoal(newGoal);
    setDeficitPercentage(getSuggestedDeficit(newGoal));
  }, [getSuggestedDeficit]);

  const nextStep = useCallback(() => {
    setStep(s => s + 1);
  }, []);

  const prevStep = useCallback(() => {
    setStep(s => s - 1);
  }, []);

  return {
    // Step management
    step,
    setStep,
    nextStep,
    prevStep,
    saving,
    setSaving,
    
    // Personal data
    gender,
    setGender,
    age,
    setAge,
    height,
    setHeight,
    weight,
    setWeight,
    
    // Goal settings
    goal,
    setGoal,
    handleGoalChange,
    activityLevel,
    setActivityLevel,
    deficitPercentage,
    setDeficitPercentage,
    
    // Targets
    targetWeight,
    setTargetWeight,
    targetBodyFat,
    setTargetBodyFat,
    goalDeadline,
    setGoalDeadline,
    
    // Validation
    errors,
    setErrors,
    clearError,
    
    // Helpers
    getSuggestedDeficit,
  };
}
