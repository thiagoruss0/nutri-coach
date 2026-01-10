import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useUserConfiguration, Phase } from './useUserConfiguration';
import { subDays, format, startOfWeek, endOfWeek } from 'date-fns';

export type SuggestionType = 'increase' | 'decrease' | 'maintain';
export type SuggestionPriority = 'high' | 'medium' | 'low';

export interface WeeklySuggestion {
  id: string;
  type: SuggestionType;
  macro: 'protein' | 'carbs' | 'fat';
  adjustment: number;
  reason: string;
  priority: SuggestionPriority;
}

export interface WeeklyStats {
  avgCaloriesConsumed: number;
  avgCaloriesTarget: number;
  avgProteinRatio: number;
  avgCarbsRatio: number;
  avgFatRatio: number;
  trainingDaysCompleted: number;
  totalDaysLogged: number;
  weightChange: number | null;
}

export function useWeeklySuggestions() {
  const { user } = useAuth();
  const { config, dailyTargets } = useUserConfiguration();
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && config && dailyTargets) {
      fetchWeeklyData();
    }
  }, [user, config, dailyTargets]);

  const fetchWeeklyData = async () => {
    if (!user || !config || !dailyTargets) return;

    setLoading(true);
    
    const today = new Date();
    const twoWeeksAgo = subDays(today, 14);
    const oneWeekAgo = subDays(today, 7);

    try {
      // Fetch meals from last week
      const { data: meals } = await supabase
        .from('consumed_meals')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', format(oneWeekAgo, 'yyyy-MM-dd'))
        .lte('date', format(today, 'yyyy-MM-dd'));

      // Fetch body evolution for weight tracking
      const { data: evolution } = await supabase
        .from('body_evolution')
        .select('date, weight')
        .eq('user_id', user.id)
        .gte('date', format(twoWeeksAgo, 'yyyy-MM-dd'))
        .order('date', { ascending: true });

      // Group meals by date
      const mealsByDate: Record<string, { protein: number; carbs: number; fat: number; calories: number }> = {};
      
      (meals || []).forEach((meal: any) => {
        if (!mealsByDate[meal.date]) {
          mealsByDate[meal.date] = { protein: 0, carbs: 0, fat: 0, calories: 0 };
        }
        const protein = Number(meal.protein_grams);
        const carbs = Number(meal.carbs_grams);
        const fat = Number(meal.fat_grams);
        
        mealsByDate[meal.date].protein += protein;
        mealsByDate[meal.date].carbs += carbs;
        mealsByDate[meal.date].fat += fat;
        mealsByDate[meal.date].calories += (protein * 4) + (carbs * 4) + (fat * 9);
      });

      const daysLogged = Object.keys(mealsByDate).length;
      
      // Calculate averages
      const totals = Object.values(mealsByDate).reduce(
        (acc, day) => ({
          protein: acc.protein + day.protein,
          carbs: acc.carbs + day.carbs,
          fat: acc.fat + day.fat,
          calories: acc.calories + day.calories,
        }),
        { protein: 0, carbs: 0, fat: 0, calories: 0 }
      );

      // Count training days completed
      const trainingDaysCompleted = Object.keys(mealsByDate).filter(date => {
        const dayOfWeek = new Date(date).getDay();
        return config.training_days.includes(dayOfWeek);
      }).length;

      // Calculate weight change
      let weightChange: number | null = null;
      if (evolution && evolution.length >= 2) {
        const firstWeight = evolution[0]?.weight;
        const lastWeight = evolution[evolution.length - 1]?.weight;
        if (firstWeight && lastWeight) {
          weightChange = lastWeight - firstWeight;
        }
      }

      setWeeklyStats({
        avgCaloriesConsumed: daysLogged > 0 ? totals.calories / daysLogged : 0,
        avgCaloriesTarget: dailyTargets.calories,
        avgProteinRatio: daysLogged > 0 && dailyTargets.protein > 0 
          ? (totals.protein / daysLogged) / dailyTargets.protein 
          : 0,
        avgCarbsRatio: daysLogged > 0 && dailyTargets.carbs > 0 
          ? (totals.carbs / daysLogged) / dailyTargets.carbs 
          : 0,
        avgFatRatio: daysLogged > 0 && dailyTargets.fat > 0 
          ? (totals.fat / daysLogged) / dailyTargets.fat 
          : 0,
        trainingDaysCompleted,
        totalDaysLogged: daysLogged,
        weightChange,
      });
    } catch (err) {
      console.error('Error fetching weekly data:', err);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = useMemo<WeeklySuggestion[]>(() => {
    if (!config || !weeklyStats || weeklyStats.totalDaysLogged < 3) return [];

    const suggestionList: WeeklySuggestion[] = [];
    const phase = config.goal as Phase;
    const { weightChange, avgCarbsRatio, avgProteinRatio } = weeklyStats;

    // Phase-specific suggestions based on weight change
    if (phase === 'CUT') {
      if (weightChange !== null) {
        const weeklyWeightPct = (weightChange / config.current_weight) * 100;
        
        if (weightChange >= 0) {
          // Weight not dropping in CUT
          suggestionList.push({
            id: 'cut_no_loss',
            type: 'decrease',
            macro: 'carbs',
            adjustment: 0.3,
            reason: `Peso não reduziu em 14 dias. Considere reduzir carboidratos em 0.3 g/kg (atual: ${config.carbs_per_kg} g/kg).`,
            priority: 'high',
          });
        } else if (weeklyWeightPct < -1) {
          // Losing too fast
          suggestionList.push({
            id: 'cut_too_fast',
            type: 'increase',
            macro: 'carbs',
            adjustment: 0.2,
            reason: 'Perda de peso muito rápida (>1%/semana). Aumente carboidratos para preservar massa magra.',
            priority: 'medium',
          });
        }
      }

      if (avgProteinRatio < 0.95) {
        suggestionList.push({
          id: 'cut_protein_low',
          type: 'maintain',
          macro: 'protein',
          adjustment: 0,
          reason: 'Proteína média abaixo de 95%. Priorize atingir a meta para preservar massa muscular no cut.',
          priority: 'high',
        });
      }
    }

    if (phase === 'MANTER') {
      if (weightChange !== null) {
        const weeklyWeightPct = (weightChange / config.current_weight) * 100;
        
        if (weeklyWeightPct > 0.5) {
          suggestionList.push({
            id: 'manter_weight_up',
            type: 'decrease',
            macro: 'carbs',
            adjustment: 0.2,
            reason: 'Peso subindo >0.5%/semana. Reduza carboidratos em 0.2 g/kg.',
            priority: 'medium',
          });
        } else if (weeklyWeightPct < -0.5) {
          suggestionList.push({
            id: 'manter_weight_down',
            type: 'increase',
            macro: 'carbs',
            adjustment: 0.2,
            reason: 'Peso caindo >0.5%/semana. Aumente carboidratos em 0.2 g/kg.',
            priority: 'medium',
          });
        }
      }
    }

    if (phase === 'GANHO') {
      if (weightChange !== null) {
        if (weightChange <= 0) {
          suggestionList.push({
            id: 'ganho_no_gain',
            type: 'increase',
            macro: 'carbs',
            adjustment: 0.3,
            reason: 'Peso não aumentou em 14 dias. Aumente carboidratos em 0.3 g/kg.',
            priority: 'high',
          });
        }
      }

      if (avgProteinRatio < 0.95) {
        suggestionList.push({
          id: 'ganho_protein_low',
          type: 'maintain',
          macro: 'protein',
          adjustment: 0,
          reason: 'Proteína média abaixo de 95% por 2+ dias. Aumente a ingestão para otimizar síntese proteica.',
          priority: 'high',
        });
      }
    }

    // General carbs alert for training days
    if (avgCarbsRatio < 0.9) {
      suggestionList.push({
        id: 'carbs_general_low',
        type: 'increase',
        macro: 'carbs',
        adjustment: 0.2,
        reason: 'Consumo médio de carboidratos abaixo de 90%. Isso pode afetar performance e recuperação.',
        priority: avgCarbsRatio < 0.8 ? 'high' : 'medium',
      });
    }

    return suggestionList;
  }, [config, weeklyStats]);

  return {
    suggestions,
    weeklyStats,
    loading,
    refetch: fetchWeeklyData,
  };
}
