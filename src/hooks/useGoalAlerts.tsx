import { useMemo } from 'react';
import { useUserConfiguration } from './useUserConfiguration';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

export type GoalAlertType = 'weight_close' | 'weight_reached' | 'body_fat_close' | 'body_fat_reached' | 'deadline_warning' | 'checkin_reminder';

export interface GoalAlert {
  id: string;
  type: GoalAlertType;
  title: string;
  message: string;
  progress: number;
  remaining: number;
  icon: '🎯' | '🏆' | '🔥' | '💪' | '⏰' | '📊';
}

export function useGoalAlerts() {
  const { config } = useUserConfiguration();

  // Fetch latest body evolution data for body fat tracking
  const { data: latestEvolution } = useQuery({
    queryKey: ['latest-body-evolution'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, body_fat_percentage, date')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching latest evolution:', error);
        return null;
      }

      return data;
    },
  });

  const alerts = useMemo<GoalAlert[]>(() => {
    if (!config) return [];

    const alertList: GoalAlert[] = [];
    const currentWeight = config.current_weight;
    const targetWeight = config.target_weight;
    const targetBodyFat = config.target_body_fat;
    const goal = config.goal;

    // Weight goal alerts
    if (targetWeight && currentWeight) {
      const weightDiff = Math.abs(currentWeight - targetWeight);
      const initialDiff = goal === 'CUT' 
        ? currentWeight - targetWeight 
        : targetWeight - currentWeight;
      
      // Only show alerts if there was an initial difference > 0
      if (initialDiff > 0) {
        const progress = Math.min(100, Math.max(0, ((initialDiff - weightDiff) / initialDiff) * 100));

        // Goal reached (within 0.5 kg)
        if (weightDiff <= 0.5) {
          alertList.push({
            id: 'weight_reached',
            type: 'weight_reached',
            title: '🏆 Meta de Peso Alcançada!',
            message: `Parabéns! Você atingiu sua meta de ${targetWeight} kg!`,
            progress: 100,
            remaining: 0,
            icon: '🏆',
          });
        }
        // Close to goal (within 2 kg or 90% progress)
        else if (weightDiff <= 2 || progress >= 90) {
          alertList.push({
            id: 'weight_close',
            type: 'weight_close',
            title: '🎯 Quase lá!',
            message: `Faltam apenas ${weightDiff.toFixed(1)} kg para atingir sua meta de ${targetWeight} kg!`,
            progress,
            remaining: weightDiff,
            icon: '🎯',
          });
        }
        // Good progress (75% or more)
        else if (progress >= 75) {
          alertList.push({
            id: 'weight_progress',
            type: 'weight_close',
            title: '💪 Excelente progresso!',
            message: `Você já perdeu ${(initialDiff - weightDiff).toFixed(1)} kg. Faltam ${weightDiff.toFixed(1)} kg!`,
            progress,
            remaining: weightDiff,
            icon: '💪',
          });
        }
      }
    }

    // Body fat goal alerts
    if (targetBodyFat && latestEvolution?.body_fat_percentage) {
      const currentBodyFat = latestEvolution.body_fat_percentage;
      const bodyFatDiff = currentBodyFat - targetBodyFat;
      
      // Only show alerts for cutting body fat
      if (bodyFatDiff > 0) {
        const progress = Math.min(100, Math.max(0, ((bodyFatDiff) / (currentBodyFat - targetBodyFat + bodyFatDiff)) * 100));

        // Goal reached (within 0.5%)
        if (bodyFatDiff <= 0.5) {
          alertList.push({
            id: 'body_fat_reached',
            type: 'body_fat_reached',
            title: '🏆 Meta de Gordura Corporal Alcançada!',
            message: `Parabéns! Você atingiu sua meta de ${targetBodyFat}% de gordura corporal!`,
            progress: 100,
            remaining: 0,
            icon: '🏆',
          });
        }
        // Close to goal (within 2%)
        else if (bodyFatDiff <= 2) {
          alertList.push({
            id: 'body_fat_close',
            type: 'body_fat_close',
            title: '🔥 Meta de gordura próxima!',
            message: `Faltam apenas ${bodyFatDiff.toFixed(1)}% para atingir sua meta de ${targetBodyFat}%!`,
            progress,
            remaining: bodyFatDiff,
            icon: '🔥',
          });
        }
      }
    }

    // Deadline alerts
    const goalDeadline = config.goal_deadline;
    if (goalDeadline && targetWeight && currentWeight) {
      const deadline = new Date(goalDeadline);
      const today = new Date();
      const daysUntilDeadline = Math.ceil(
        (deadline.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
      );
      
      const weightDiff = Math.abs(currentWeight - targetWeight);
      
      // Warning when deadline is close but goal not reached
      if (daysUntilDeadline > 0 && daysUntilDeadline <= 14 && weightDiff > 0.5) {
        const weeksLeft = Math.ceil(daysUntilDeadline / 7);
        alertList.push({
          id: 'deadline_approaching',
          type: 'deadline_warning',
          title: '⏰ Prazo se aproximando!',
          message: `Faltam ${daysUntilDeadline} dias e ${weightDiff.toFixed(1)} kg para a meta`,
          progress: Math.min(100, (14 - daysUntilDeadline) / 14 * 100),
          remaining: daysUntilDeadline,
          icon: '⏰',
        });
      }
      
      // Alert when deadline has passed but goal not reached
      if (daysUntilDeadline <= 0 && weightDiff > 0.5) {
        alertList.push({
          id: 'deadline_passed',
          type: 'deadline_warning',
          title: '⏰ Prazo expirado',
          message: `O prazo passou e faltam ${weightDiff.toFixed(1)} kg para a meta. Considere definir um novo prazo.`,
          progress: 100,
          remaining: 0,
          icon: '⏰',
        });
      }
    }

    return alertList;
  }, [config, latestEvolution]);

  return {
    alerts,
    hasGoalAlerts: alerts.length > 0,
  };
}
