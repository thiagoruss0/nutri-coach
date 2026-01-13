import { useMemo } from 'react';
import { useUserConfiguration } from './useUserConfiguration';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { startOfMonth, subMonths, format, getDate } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export type GoalAlertType = 'weight_close' | 'weight_reached' | 'body_fat_close' | 'body_fat_reached' | 'deadline_warning' | 'checkin_reminder' | 'report_reminder';

export interface GoalAlert {
  id: string;
  type: GoalAlertType;
  title: string;
  message: string;
  progress: number;
  remaining: number;
  icon: '🎯' | '🏆' | '🔥' | '💪' | '⏰' | '📊' | '📝';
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

  // Fetch first body evolution data for initial body fat tracking
  const { data: firstEvolution } = useQuery({
    queryKey: ['first-body-evolution'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, body_fat_percentage, date')
        .eq('user_id', user.id)
        .not('body_fat_percentage', 'is', null)
        .order('date', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching first evolution:', error);
        return null;
      }

      return data;
    },
  });

  // Fetch monthly reports to check for pending report
  const { data: monthlyReports } = useQuery({
    queryKey: ['monthly-reports-check'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('monthly_reports')
        .select('report_month')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching monthly reports:', error);
        return [];
      }

      return data || [];
    },
  });

  const alerts = useMemo<GoalAlert[]>(() => {
    if (!config) return [];

    const alertList: GoalAlert[] = [];
    const currentWeight = config.current_weight;
    const targetWeight = config.target_weight;
    const targetBodyFat = config.target_body_fat;
    const goal = config.goal;

    // Monthly report reminder (first 5 days of month)
    const today = new Date();
    const dayOfMonth = getDate(today);
    if (dayOfMonth <= 5 && monthlyReports) {
      const lastMonth = startOfMonth(subMonths(today, 1));
      const lastMonthStr = format(lastMonth, 'yyyy-MM-dd');
      const hasLastMonthReport = monthlyReports.some(r => r.report_month === lastMonthStr);
      
      if (!hasLastMonthReport) {
        const lastMonthLabel = format(lastMonth, "MMMM", { locale: ptBR });
        alertList.push({
          id: 'monthly_report_pending',
          type: 'report_reminder',
          title: '📝 Relatório Mensal Disponível',
          message: `Gere o relatório de ${lastMonthLabel} para ver seu progresso completo`,
          progress: 0,
          remaining: 0,
          icon: '📝',
        });
      }
    }

    // Weight goal alerts
    if (targetWeight && currentWeight) {
      const weightDiff = Math.abs(currentWeight - targetWeight);
      
      // Determinar se a meta foi realmente atingida baseado no objetivo
      const isGoalAchieved = goal === 'CUT' 
        ? currentWeight <= targetWeight  // Para CUT: peso deve ser menor ou igual à meta
        : goal === 'GANHO'
        ? currentWeight >= targetWeight  // Para GANHO: peso deve ser maior ou igual à meta
        : weightDiff <= 0.3;             // Para MANTER: margem pequena de 300g
      
      // Calcular progresso baseado no objetivo
      const initialDiff = goal === 'CUT' 
        ? currentWeight - targetWeight 
        : goal === 'GANHO'
        ? targetWeight - currentWeight
        : weightDiff;
      
      const progress = isGoalAchieved 
        ? 100 
        : initialDiff > 0 
          ? Math.min(99, Math.max(0, ((initialDiff - weightDiff) / initialDiff) * 100))
          : initialDiff === 0 
            ? 100  // Meta já atingida - proteção contra divisão por zero
            : 0;   // initialDiff < 0 (edge case seguro)

      if (isGoalAchieved) {
        // Meta realmente alcançada
        alertList.push({
          id: 'weight_reached',
          type: 'weight_reached',
          title: '🏆 Meta de Peso Alcançada!',
          message: `Parabéns! Você atingiu sua meta de ${targetWeight} kg!`,
          progress: 100,
          remaining: 0,
          icon: '🏆',
        });
      } else if (weightDiff <= 1) {
        // Quase lá - a menos de 1kg da meta
        alertList.push({
          id: 'weight_close',
          type: 'weight_close',
          title: '🎯 Quase lá!',
          message: `Faltam apenas ${weightDiff.toFixed(1)} kg para atingir sua meta de ${targetWeight} kg!`,
          progress,
          remaining: weightDiff,
          icon: '🎯',
        });
      } else if (weightDiff <= 2 || progress >= 90) {
        // Próximo da meta
        alertList.push({
          id: 'weight_close',
          type: 'weight_close',
          title: '🎯 Progresso excelente!',
          message: `Faltam ${weightDiff.toFixed(1)} kg para atingir sua meta de ${targetWeight} kg!`,
          progress,
          remaining: weightDiff,
          icon: '🎯',
        });
      } else if (progress >= 50) {
        // Progresso significativo
        const progressText = goal === 'CUT' ? 'perdeu' : goal === 'GANHO' ? 'ganhou' : 'ajustou';
        alertList.push({
          id: 'weight_progress',
          type: 'weight_close',
          title: '💪 Bom progresso!',
          message: `Você já ${progressText} ${Math.abs(initialDiff - weightDiff).toFixed(1)} kg. Faltam ${weightDiff.toFixed(1)} kg!`,
          progress,
          remaining: weightDiff,
          icon: '💪',
        });
      }
    }

    // Body fat goal alerts
    if (targetBodyFat && latestEvolution?.body_fat_percentage) {
      const currentBodyFat = latestEvolution.body_fat_percentage;
      const initialBodyFat = firstEvolution?.body_fat_percentage ?? currentBodyFat;
      
      const bodyFatDiff = currentBodyFat - targetBodyFat;
      const initialDiff = initialBodyFat - targetBodyFat;
      
      // Meta alcançada se gordura atual <= meta
      const isGoalAchieved = currentBodyFat <= targetBodyFat;
      
      // Calcular progresso real baseado no valor inicial
      const progress = isGoalAchieved
        ? 100
        : initialDiff > 0
          ? Math.min(99, Math.max(0, ((initialDiff - bodyFatDiff) / initialDiff) * 100))
          : initialDiff === 0
            ? 100  // Já estava na meta inicialmente
            : 0;   // Edge case: começou abaixo da meta

      if (isGoalAchieved || bodyFatDiff <= 0.5) {
        alertList.push({
          id: 'body_fat_reached',
          type: 'body_fat_reached',
          title: '🏆 Meta de Gordura Corporal Alcançada!',
          message: `Parabéns! Você atingiu sua meta de ${targetBodyFat}% de gordura corporal!`,
          progress: 100,
          remaining: 0,
          icon: '🏆',
        });
      } else if (bodyFatDiff <= 2) {
        alertList.push({
          id: 'body_fat_close',
          type: 'body_fat_close',
          title: '🔥 Meta de gordura próxima!',
          message: `Faltam apenas ${bodyFatDiff.toFixed(1)}% para atingir sua meta de ${targetBodyFat}%!`,
          progress,
          remaining: bodyFatDiff,
          icon: '🔥',
        });
      } else if (progress >= 50) {
        // Alerta de progresso significativo
        alertList.push({
          id: 'body_fat_progress',
          type: 'body_fat_close',
          title: '💪 Bom progresso de gordura!',
          message: `Você já reduziu ${(initialBodyFat - currentBodyFat).toFixed(1)}%. Faltam ${bodyFatDiff.toFixed(1)}%!`,
          progress,
          remaining: bodyFatDiff,
          icon: '💪',
        });
      }
    }

    // Deadline alerts
    const goalDeadline = config.goal_deadline;
    if (goalDeadline && targetWeight && currentWeight) {
      const deadline = new Date(goalDeadline);
      const daysUntilDeadline = Math.ceil(
        (deadline.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
      );
      
      const weightDiff = Math.abs(currentWeight - targetWeight);
      
      if (daysUntilDeadline > 0 && daysUntilDeadline <= 14 && weightDiff > 0.5) {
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
  }, [config, latestEvolution, firstEvolution, monthlyReports]);

  return {
    alerts,
    hasGoalAlerts: alerts.length > 0,
  };
}
