import { useMemo } from 'react';
import { ACTIVITY_LEVELS } from '@/components/TDEECalculator';
import { Phase } from '@/hooks/useUserConfiguration';
import { DeadlineFeasibility } from '../types';
import { CALORIES_PER_KG_FAT } from '@/utils/nutrition';

interface CalculationParams {
  weight: string;
  height: string;
  age: string;
  gender: 'male' | 'female';
  activityLevel: string;
  deficitPercentage: number;
  goal: Phase;
  targetWeight: string;
  goalDeadline: string;
}

export function useOnboardingCalculations({
  weight,
  height,
  age,
  gender,
  activityLevel,
  deficitPercentage,
  goal,
  targetWeight,
  goalDeadline,
}: CalculationParams) {
  const estimatedTDEE = useMemo(() => {
    const weightNum = parseFloat(weight) || 70;
    const heightNum = parseFloat(height) || 175;
    const ageNum = parseInt(age) || 30;
    
    // Mifflin-St Jeor formula
    const bmr = gender === 'male'
      ? (10 * weightNum) + (6.25 * heightNum) - (5 * ageNum) + 5
      : (10 * weightNum) + (6.25 * heightNum) - (5 * ageNum) - 161;
    
    const multiplier = ACTIVITY_LEVELS.find(l => l.value === activityLevel)?.multiplier || 1.55;
    return bmr * multiplier;
  }, [weight, height, age, gender, activityLevel]);

  const targetCalories = useMemo(() => {
    if (goal === 'GANHO') {
      return estimatedTDEE * (1 + deficitPercentage / 100);
    }
    return estimatedTDEE * (1 - deficitPercentage / 100);
  }, [estimatedTDEE, deficitPercentage, goal]);

  const weeklyWeightChange = useMemo(() => {
    const dailyDeficit = estimatedTDEE - targetCalories;
    return (dailyDeficit * 7) / CALORIES_PER_KG_FAT;
  }, [estimatedTDEE, targetCalories]);

  const estimatedWeeksToGoal = useMemo(() => {
    const currentWeightNum = parseFloat(weight);
    const targetWeightNum = parseFloat(targetWeight);
    
    if (!targetWeight || isNaN(targetWeightNum) || weeklyWeightChange === 0) {
      return null;
    }
    
    const weightDiff = Math.abs(currentWeightNum - targetWeightNum);
    const weeklyChange = Math.abs(weeklyWeightChange);
    
    return Math.ceil(weightDiff / weeklyChange);
  }, [weight, targetWeight, weeklyWeightChange]);

  const deadlineFeasibility = useMemo((): DeadlineFeasibility | null => {
    if (!goalDeadline || !estimatedWeeksToGoal) return null;
    
    const deadlineDate = new Date(goalDeadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const diffTime = deadlineDate.getTime() - today.getTime();
    const weeksUntilDeadline = Math.ceil(diffTime / (7 * 24 * 60 * 60 * 1000));
    
    let status: 'on_track' | 'tight' | 'insufficient';
    if (weeksUntilDeadline >= estimatedWeeksToGoal * 1.1) {
      status = 'on_track';
    } else if (weeksUntilDeadline >= estimatedWeeksToGoal) {
      status = 'tight';
    } else {
      status = 'insufficient';
    }
    
    return {
      feasible: weeksUntilDeadline >= estimatedWeeksToGoal,
      weeksUntilDeadline,
      estimatedWeeks: estimatedWeeksToGoal,
      weeksDifference: weeksUntilDeadline - estimatedWeeksToGoal,
      status,
    };
  }, [goalDeadline, estimatedWeeksToGoal]);

  return {
    estimatedTDEE,
    targetCalories,
    weeklyWeightChange,
    estimatedWeeksToGoal,
    deadlineFeasibility,
  };
}
