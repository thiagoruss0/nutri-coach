import { useCallback } from 'react';
import { ValidationErrors } from '../types';
import { VALIDATION_RANGES } from '../constants';
import { Phase } from '@/hooks/useUserConfiguration';

interface ValidationParams {
  age: string;
  height: string;
  weight: string;
  targetWeight: string;
  targetBodyFat: string;
  goalDeadline: string;
  goal: Phase;
  setErrors: React.Dispatch<React.SetStateAction<ValidationErrors>>;
}

export function useOnboardingValidation({
  age,
  height,
  weight,
  targetWeight,
  targetBodyFat,
  goalDeadline,
  goal,
  setErrors,
}: ValidationParams) {
  const validatePersonalData = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const ageNum = parseInt(age);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (!age || isNaN(ageNum)) {
      newErrors.age = 'Por favor, informe sua idade';
    } else if (ageNum < VALIDATION_RANGES.age.min) {
      newErrors.age = `Idade mínima: ${VALIDATION_RANGES.age.min} anos`;
    } else if (ageNum > VALIDATION_RANGES.age.max) {
      newErrors.age = `Idade máxima: ${VALIDATION_RANGES.age.max} anos`;
    }

    if (!height || isNaN(heightNum)) {
      newErrors.height = 'Por favor, informe sua altura';
    } else if (heightNum < VALIDATION_RANGES.height.min) {
      newErrors.height = `Altura mínima: ${VALIDATION_RANGES.height.min} cm`;
    } else if (heightNum > VALIDATION_RANGES.height.max) {
      newErrors.height = `Altura máxima: ${VALIDATION_RANGES.height.max} cm`;
    }

    if (!weight || isNaN(weightNum)) {
      newErrors.weight = 'Por favor, informe seu peso';
    } else if (weightNum < VALIDATION_RANGES.weight.min) {
      newErrors.weight = `Peso mínimo: ${VALIDATION_RANGES.weight.min} kg`;
    } else if (weightNum > VALIDATION_RANGES.weight.max) {
      newErrors.weight = `Peso máximo: ${VALIDATION_RANGES.weight.max} kg`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [age, height, weight, setErrors]);

  const validateTargetWeight = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const currentWeightNum = parseFloat(weight);
    const targetWeightNum = parseFloat(targetWeight);

    if (targetWeight && !isNaN(targetWeightNum)) {
      if (targetWeightNum < VALIDATION_RANGES.targetWeight.min) {
        newErrors.targetWeight = `Meta mínima: ${VALIDATION_RANGES.targetWeight.min} kg`;
      } else if (targetWeightNum > VALIDATION_RANGES.targetWeight.max) {
        newErrors.targetWeight = `Meta máxima: ${VALIDATION_RANGES.targetWeight.max} kg`;
      } else if (targetWeightNum === currentWeightNum) {
        newErrors.targetWeight = 'Meta deve ser diferente do peso atual';
      } else if (goal === 'CUT' && targetWeightNum > currentWeightNum) {
        newErrors.targetWeight = 'Para CUT, a meta deve ser menor que o peso atual';
      } else if (goal === 'GANHO' && targetWeightNum < currentWeightNum) {
        newErrors.targetWeight = 'Para GANHO, a meta deve ser maior que o peso atual';
      }
    }

    setErrors(prev => ({ ...prev, ...newErrors }));
    return !newErrors.targetWeight;
  }, [weight, targetWeight, goal, setErrors]);

  const validateTargetBodyFat = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const targetBodyFatNum = parseFloat(targetBodyFat);

    if (targetBodyFat && !isNaN(targetBodyFatNum)) {
      if (targetBodyFatNum < VALIDATION_RANGES.targetBodyFat.min) {
        newErrors.targetBodyFat = `Meta mínima: ${VALIDATION_RANGES.targetBodyFat.min}%`;
      } else if (targetBodyFatNum > VALIDATION_RANGES.targetBodyFat.max) {
        newErrors.targetBodyFat = `Meta máxima: ${VALIDATION_RANGES.targetBodyFat.max}%`;
      }
    }

    setErrors(prev => ({ ...prev, ...newErrors }));
    return !newErrors.targetBodyFat;
  }, [targetBodyFat, setErrors]);

  const validateGoalDeadline = useCallback((): boolean => {
    if (!goalDeadline) return true;
    
    const deadline = new Date(goalDeadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deadline.setHours(0, 0, 0, 0);
    
    if (deadline <= today) {
      setErrors(prev => ({ ...prev, goalDeadline: 'A data da meta deve ser no futuro' }));
      return false;
    }
    
    return true;
  }, [goalDeadline, setErrors]);

  const canProceed = useCallback((step: number): boolean => {
    switch (step) {
      case 1: {
        const ageNum = parseInt(age);
        const heightNum = parseFloat(height);
        const weightNum = parseFloat(weight);
        return (
          !isNaN(ageNum) && ageNum >= VALIDATION_RANGES.age.min && ageNum <= VALIDATION_RANGES.age.max &&
          !isNaN(heightNum) && heightNum >= VALIDATION_RANGES.height.min && heightNum <= VALIDATION_RANGES.height.max &&
          !isNaN(weightNum) && weightNum >= VALIDATION_RANGES.weight.min && weightNum <= VALIDATION_RANGES.weight.max
        );
      }
      case 2:
      case 3:
      case 4:
      case 5:
        return true;
      default:
        return false;
    }
  }, [age, height, weight]);

  return {
    validatePersonalData,
    validateTargetWeight,
    validateTargetBodyFat,
    validateGoalDeadline,
    canProceed,
  };
}
