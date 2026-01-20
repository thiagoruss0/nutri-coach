import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useUserConfiguration } from './useUserConfiguration';
import { differenceInDays, startOfWeek, endOfWeek, subWeeks, format, addWeeks } from 'date-fns';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';
import { CALORIES_PER_KG_FAT } from '@/utils/nutrition';

const log = createLogger('WeeklyCheckin');

export type PaceStatus = 'on_track' | 'ahead' | 'behind' | 'significantly_behind';

export interface WeeklyCheckin {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  expected_weight: number;
  actual_weight: number | null;
  weight_deviation: number | null;
  pace_status: PaceStatus | null;
  deficit_before: number | null;
  deficit_after: number | null;
  adjustment_applied: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckinAnalysis {
  isCheckinDue: boolean;
  daysSinceLastWeight: number;
  daysSinceLastCheckin: number;
  expectedWeight: number;
  actualWeight: number | null;
  deviation: number;
  deviationPercentage: number;
  paceStatus: PaceStatus;
  suggestedDeficitAdjustment: number;
  newDeficitPercentage: number;
  weekStart: Date;
  weekEnd: Date;
}

export function useWeeklyCheckin() {
  const { user } = useAuth();
  const { config, updateConfig } = useUserConfiguration();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch last weight record
  const { data: lastWeightRecord } = useQuery({
    queryKey: ['last-weight-record', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from('body_evolution')
        .select('date, weight')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch last checkin
  const { data: lastCheckin } = useQuery({
    queryKey: ['last-checkin', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from('weekly_checkins')
        .select('*')
        .eq('user_id', user.id)
        .order('week_start', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as WeeklyCheckin | null;
    },
    enabled: !!user?.id,
  });

  // Fetch checkin history
  const { data: checkinHistory = [] } = useQuery({
    queryKey: ['checkin-history', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('weekly_checkins')
        .select('*')
        .eq('user_id', user.id)
        .order('week_start', { ascending: false })
        .limit(12);
      
      if (error) throw error;
      return data as WeeklyCheckin[];
    },
    enabled: !!user?.id,
  });

  // Calculate weekly change based on config
  const weeklyChange = useMemo(() => {
    const isGaining = config?.goal === 'GANHO';
    
    // Fallback se não usar TDEE
    if (!config?.use_tdee_based_targets || !config.tdee) {
      return isGaining ? 0.3 : -0.5;
    }
    
    if (isGaining) {
      // Para GANHO: superávit de ~10% do TDEE
      const surplusPercentage = 0.10;
      const dailySurplus = config.tdee * surplusPercentage;
      const weeklySurplus = dailySurplus * 7;
      return weeklySurplus / CALORIES_PER_KG_FAT; // POSITIVO para ganho
    } else {
      // Para CUT/MANTER: usar deficit_percentage
      const deficitPct = config.deficit_percentage || 0.20;
      const dailyDeficit = config.tdee * deficitPct;
      const weeklyDeficit = dailyDeficit * 7;
      return -(weeklyDeficit / CALORIES_PER_KG_FAT); // NEGATIVO para perda
    }
  }, [config]);

  // Calculate expected weight for a given date
  const calculateExpectedWeight = (startWeight: number, startDate: Date, targetDate: Date): number => {
    const weeksElapsed = differenceInDays(targetDate, startDate) / 7;
    return startWeight + (weeklyChange * weeksElapsed);
  };

  // Calculate smart expected weight considering proximity to goal
  const calculateSmartExpectedWeight = (baseWeight: number, startDate: Date, targetDate: Date): number => {
    const targetWeight = config?.target_weight;
    const isGaining = config?.goal === 'GANHO';
    
    // Se não tem meta definida, usar cálculo padrão
    if (!targetWeight) {
      return calculateExpectedWeight(baseWeight, startDate, targetDate);
    }
    
    const standardExpected = calculateExpectedWeight(baseWeight, startDate, targetDate);
    
    // Para GANHO: se o peso esperado ultrapassou a meta, usar a meta
    if (isGaining && standardExpected > targetWeight) {
      return targetWeight;
    }
    
    // Para CUT: se o peso esperado ficou abaixo da meta, usar a meta
    if (!isGaining && standardExpected < targetWeight) {
      return targetWeight;
    }
    
    return standardExpected;
  };

  // Determine pace status based on deviation AND proximity to goal
  const determinePaceStatus = (expected: number, actual: number): PaceStatus => {
    const isGaining = config?.goal === 'GANHO';
    const targetWeight = config?.target_weight;
    
    // REGRA ESPECIAL: Se está muito próximo da meta, ser mais leniente
    if (targetWeight) {
      const distanceToGoal = Math.abs(targetWeight - actual);
      
      // Praticamente atingiu a meta (dentro de 0.3kg)!
      if (distanceToGoal <= 0.3) {
        return 'on_track';
      }
      
      // Muito próximo da meta (dentro de 0.5kg) - ser mais leniente
      if (distanceToGoal <= 0.5) {
        // Para GANHO: se está abaixo da meta mas próximo
        if (isGaining && actual < targetWeight) {
          return 'on_track';
        }
        // Para CUT: se está acima da meta mas próximo
        if (!isGaining && actual > targetWeight) {
          return 'on_track';
        }
      }
    }
    
    // Lógica padrão baseada em desvio
    const deviation = actual - expected;
    
    if (isGaining) {
      if (deviation >= 0.3) return 'ahead';
      if (deviation >= -0.2) return 'on_track';
      if (deviation >= -0.5) return 'behind';
      return 'significantly_behind';
    } else {
      if (deviation <= -0.3) return 'ahead';
      if (deviation <= 0.2) return 'on_track';
      if (deviation <= 0.5) return 'behind';
      return 'significantly_behind';
    }
  };

  // Calculate deficit adjustment based on pace
  const calculateDeficitAdjustment = (paceStatus: PaceStatus, currentDeficit: number): number => {
    switch (paceStatus) {
      case 'ahead':
        return Math.max(0.05, currentDeficit - 0.025);
      case 'on_track':
        return currentDeficit;
      case 'behind':
        return Math.min(0.35, currentDeficit + 0.025);
      case 'significantly_behind':
        return Math.min(0.35, currentDeficit + 0.05);
    }
  };

  // Analysis of current check-in status
  const analysis: CheckinAnalysis | null = useMemo(() => {
    if (!config || !lastWeightRecord) return null;

    const today = new Date();
    const lastWeightDate = new Date(lastWeightRecord.date);
    const daysSinceLastWeight = differenceInDays(today, lastWeightDate);
    
    const lastCheckinDate = lastCheckin ? new Date(lastCheckin.week_end) : null;
    const daysSinceLastCheckin = lastCheckinDate 
      ? differenceInDays(today, lastCheckinDate)
      : 999;

    // Check-in is due if 7+ days since last weight record OR last checkin
    const isCheckinDue = daysSinceLastWeight >= 7 || daysSinceLastCheckin >= 7;

    // Calculate week boundaries
    const weekStart = startOfWeek(subWeeks(today, 1), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(subWeeks(today, 1), { weekStartsOn: 1 });

    // CORREÇÃO: Usar último peso registrado como base, não config.current_weight
    const startWeight = lastWeightRecord?.weight || config.current_weight || 70;
    const startDate = lastCheckin 
      ? new Date(lastCheckin.week_end)
      : subWeeks(today, 1);

    // Calculate expected weight - usar peso do último checkin ou peso inicial correto
    const baseWeight = lastCheckin?.actual_weight || startWeight;
    const expectedWeight = calculateSmartExpectedWeight(
      baseWeight,
      startDate,
      today
    );

    const actualWeight = lastWeightRecord.weight;
    const deviation = actualWeight - expectedWeight;
    const deviationPercentage = expectedWeight !== 0 
      ? (deviation / expectedWeight) * 100 
      : 0;
    
    const paceStatus = determinePaceStatus(expectedWeight, actualWeight);
    const currentDeficit = config.deficit_percentage || 0.2;
    const newDeficitPercentage = calculateDeficitAdjustment(paceStatus, currentDeficit);
    const suggestedDeficitAdjustment = newDeficitPercentage - currentDeficit;

    return {
      isCheckinDue,
      daysSinceLastWeight,
      daysSinceLastCheckin,
      expectedWeight,
      actualWeight,
      deviation,
      deviationPercentage,
      paceStatus,
      suggestedDeficitAdjustment,
      newDeficitPercentage,
      weekStart,
      weekEnd,
    };
  }, [config, lastWeightRecord, lastCheckin, weeklyChange]);

  // Save check-in mutation
  const saveCheckinMutation = useMutation({
    mutationFn: async (params: {
      applyAdjustment: boolean;
      notes?: string;
    }) => {
      if (!user?.id || !analysis || !config) {
        throw new Error('Missing required data');
      }

      setIsProcessing(true);

      const checkinData = {
        user_id: user.id,
        week_start: format(analysis.weekStart, 'yyyy-MM-dd'),
        week_end: format(analysis.weekEnd, 'yyyy-MM-dd'),
        expected_weight: analysis.expectedWeight,
        actual_weight: analysis.actualWeight,
        weight_deviation: analysis.deviation,
        pace_status: analysis.paceStatus,
        deficit_before: config.deficit_percentage,
        deficit_after: params.applyAdjustment ? analysis.newDeficitPercentage : config.deficit_percentage,
        adjustment_applied: params.applyAdjustment,
        notes: params.notes || null,
      };

      const { data, error } = await supabase
        .from('weekly_checkins')
        .upsert(checkinData, { onConflict: 'user_id,week_start' })
        .select()
        .single();

      if (error) throw error;

      // Apply deficit adjustment if requested
      if (params.applyAdjustment && analysis.newDeficitPercentage !== config.deficit_percentage) {
        await updateConfig({ deficit_percentage: analysis.newDeficitPercentage });
      }

      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['last-checkin'] });
      queryClient.invalidateQueries({ queryKey: ['checkin-history'] });
      
      if (variables.applyAdjustment) {
        toast.success('Check-in salvo e déficit ajustado!');
      } else {
        toast.success('Check-in semanal registrado!');
      }
      
      setIsProcessing(false);
    },
    onError: (error) => {
      log.error('Error saving checkin:', error);
      toast.error('Erro ao salvar check-in');
      setIsProcessing(false);
    },
  });

  return {
    analysis,
    lastCheckin,
    checkinHistory,
    isProcessing,
    saveCheckin: saveCheckinMutation.mutate,
    weeklyChange,
  };
}
