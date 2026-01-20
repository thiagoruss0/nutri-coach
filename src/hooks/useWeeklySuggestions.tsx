import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useUserConfiguration, Phase } from './useUserConfiguration';
import { subDays, format, differenceInWeeks, parseISO } from 'date-fns';
import { createLogger } from '@/utils/logger';
import { calculateCalories } from '@/utils/nutrition';

const log = createLogger('WeeklySuggestions');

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
  consecutiveLowProteinDays: number;
  bodyFatChange: number | null;
  avgStrength: number | null;
  avgFatigue: number | null;
}

export function useWeeklySuggestions() {
  const { user } = useAuth();
  const { config, dailyTargets } = useUserConfiguration();
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchWeeklyData = useCallback(async () => {
    if (!user || !config || !dailyTargets) return;

    setLoading(true);
    
    const today = new Date();
    const twoWeeksAgo = subDays(today, 14);
    const oneWeekAgo = subDays(today, 7);
    const fourWeeksAgo = subDays(today, 28);

    try {
      // Fetch meals from last week
      const { data: meals } = await supabase
        .from('consumed_meals')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', format(oneWeekAgo, 'yyyy-MM-dd'))
        .lte('date', format(today, 'yyyy-MM-dd'));

      // Fetch body evolution for weight tracking (14 days) and body fat (4 weeks)
      const { data: evolution } = await supabase
        .from('body_evolution')
        .select('date, weight, body_fat_percentage')
        .eq('user_id', user.id)
        .gte('date', format(fourWeeksAgo, 'yyyy-MM-dd'))
        .order('date', { ascending: true });

      // Fetch performance logs from last week
      const { data: performanceLogs } = await supabase
        .from('performance_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', format(oneWeekAgo, 'yyyy-MM-dd'));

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
        mealsByDate[meal.date].calories += calculateCalories(protein, carbs, fat);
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
      const trainingDaysCompleted = Object.keys(mealsByDate).filter(dateStr => {
        const dayOfWeek = parseISO(dateStr).getDay();
        return config.training_days.includes(dayOfWeek);
      }).length;

      // Calculate weight change (last 14 days)
      let weightChange: number | null = null;
      const recentEvolution = evolution?.filter(e => 
        new Date(e.date) >= twoWeeksAgo
      ) || [];
      
      if (recentEvolution.length >= 2) {
        const firstWeight = recentEvolution[0]?.weight;
        const lastWeight = recentEvolution[recentEvolution.length - 1]?.weight;
        if (firstWeight && lastWeight) {
          weightChange = Number(lastWeight) - Number(firstWeight);
        }
      }

      // Calculate consecutive low protein days
      const dailyProteinRatios: { date: string; ratio: number }[] = [];
      Object.entries(mealsByDate).forEach(([date, totals]) => {
        const proteinRatio = dailyTargets.protein > 0 
          ? totals.protein / dailyTargets.protein 
          : 0;
        dailyProteinRatios.push({ date, ratio: proteinRatio });
      });

      // Sort by date descending (most recent first)
      dailyProteinRatios.sort((a, b) => b.date.localeCompare(a.date));

      let consecutiveLowProteinDays = 0;
      for (const day of dailyProteinRatios) {
        if (day.ratio < 0.95) {
          consecutiveLowProteinDays++;
        } else {
          break; // Stop counting if a day meets the target
        }
      }

      // Calculate body fat change over 4 weeks
      let bodyFatChange: number | null = null;
      if (evolution && evolution.length >= 2) {
        const recordsWithBF = evolution.filter(e => e.body_fat_percentage != null);
        if (recordsWithBF.length >= 2) {
          const firstBF = Number(recordsWithBF[0].body_fat_percentage);
          const lastBF = Number(recordsWithBF[recordsWithBF.length - 1].body_fat_percentage);
          bodyFatChange = lastBF - firstBF;
        }
      }

      // Calculate average strength and fatigue
      const avgStrength = performanceLogs && performanceLogs.length > 0
        ? performanceLogs.reduce((sum: number, l: any) => sum + l.strength_level, 0) / performanceLogs.length
        : null;

      const avgFatigue = performanceLogs && performanceLogs.length > 0
        ? performanceLogs.reduce((sum: number, l: any) => sum + l.fatigue_level, 0) / performanceLogs.length
        : null;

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
        consecutiveLowProteinDays,
        bodyFatChange,
        avgStrength,
        avgFatigue,
      });
    } catch (err) {
      log.error('Error fetching weekly data:', err);
    } finally {
      setLoading(false);
    }
  }, [user, config, dailyTargets]);

  useEffect(() => {
    if (user && config && dailyTargets) {
      fetchWeeklyData();
    }
  }, [user, config, dailyTargets, fetchWeeklyData]);

  const suggestions = useMemo<WeeklySuggestion[]>(() => {
    if (!config || !weeklyStats || weeklyStats.totalDaysLogged < 3) return [];

    const suggestionList: WeeklySuggestion[] = [];
    const phase = config.goal as Phase;
    const { weightChange, avgCarbsRatio, consecutiveLowProteinDays, bodyFatChange, avgStrength, avgFatigue } = weeklyStats;

    // ========== CUT PHASE ==========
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

      // Strength/fatigue check for CUT
      if (avgStrength !== null && avgFatigue !== null) {
        if (avgStrength <= 2 && avgFatigue >= 4) {
          suggestionList.push({
            id: 'cut_fatigue_high',
            type: 'increase',
            macro: 'carbs',
            adjustment: 0.3,
            reason: `Força baixa (${avgStrength.toFixed(1)}/5) e fadiga alta (${avgFatigue.toFixed(1)}/5) indicam déficit excessivo. Aumente carboidratos em dias de treino em 0.3 g/kg.`,
            priority: 'high',
          });
        }
      }

      if (weeklyStats.avgProteinRatio < 0.95) {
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

    // ========== MANTER PHASE ==========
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

    // ========== GANHO PHASE ==========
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

      // Consecutive low protein days check
      if (consecutiveLowProteinDays >= 2) {
        suggestionList.push({
          id: 'ganho_protein_consecutive',
          type: 'maintain',
          macro: 'protein',
          adjustment: 0,
          reason: `Proteína abaixo de 95% por ${consecutiveLowProteinDays} dias seguidos. Isso compromete a síntese proteica e ganhos musculares.`,
          priority: 'high',
        });
      }

      // Body fat increase check (4 weeks) - threshold 1.5% para evitar falsos positivos da margem de erro de bioimpedância
      if (bodyFatChange !== null && bodyFatChange >= 1.5) {
        suggestionList.push({
          id: 'ganho_bf_increase',
          type: 'decrease',
          macro: 'carbs',
          adjustment: 0.3,
          reason: `Body fat aumentou ${bodyFatChange.toFixed(1)}% em 4 semanas. Reduza carboidratos em 0.3 g/kg para limitar ganho de gordura.`,
          priority: 'high',
        });
      }
    }

    // ========== GENERAL ALERTS ==========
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

    // ========== METABOLIC ADAPTATION WARNING ==========
    // After 8+ weeks in CUT phase, warn about potential metabolic adaptation
    if (phase === 'CUT' && config.phase_started_at) {
      const weeksInPhase = differenceInWeeks(new Date(), new Date(config.phase_started_at));
      
      if (weeksInPhase >= 12) {
        suggestionList.push({
          id: 'metabolic_adaptation_urgent',
          type: 'maintain',
          macro: 'carbs',
          adjustment: 0,
          reason: `Você está em déficit calórico há ${weeksInPhase} semanas. Seu metabolismo provavelmente se adaptou significativamente. Recomendamos fortemente uma semana de manutenção (diet break) ou recalcular seu TDEE.`,
          priority: 'high',
        });
      } else if (weeksInPhase >= 8) {
        suggestionList.push({
          id: 'metabolic_adaptation_warning',
          type: 'maintain',
          macro: 'carbs',
          adjustment: 0,
          reason: `Você está em déficit calórico há ${weeksInPhase} semanas. Seu metabolismo pode ter se adaptado. Considere uma semana de manutenção (diet break) ou recalcular seu TDEE.`,
          priority: 'medium',
        });
      }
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
