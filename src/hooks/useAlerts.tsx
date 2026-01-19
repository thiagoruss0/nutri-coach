import { useMemo } from 'react';
import { useUserConfiguration, Phase } from './useUserConfiguration';
import { parseLocalDate } from './useLocalDate';

export type AlertLevel = 'ok' | 'warning' | 'danger' | 'success';
export type AlertType = 'carbs_low' | 'protein_low' | 'calories_low' | 'calories_high' | 'training_day_carbs' | 'goal_progress';

export interface Alert {
  id: string;
  type: AlertType;
  level: AlertLevel;
  title: string;
  message: string;
  value: number;
  threshold: number;
}

export interface MacroStatus {
  level: AlertLevel;
  label: string;
  ratio: number;
}

export interface TotalConsumed {
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export interface UseAlertsParams {
  date: string;
  totalConsumed: TotalConsumed;
}

const PHASE_MESSAGES: Record<Phase, { carbsLow: string; proteinLow: string }> = {
  CUT: {
    carbsLow: 'Em dia de treino, carbo baixo pode comprometer performance e preservação muscular.',
    proteinLow: 'Proteína abaixo do ideal pode resultar em perda de massa magra durante o cut.',
  },
  MANTER: {
    carbsLow: 'Carbo abaixo do planejado pode impactar sua energia e recuperação.',
    proteinLow: 'Manter proteína alta é essencial para recomposição corporal.',
  },
  GANHO: {
    carbsLow: 'Carbo insuficiente limita ganhos de massa e recuperação muscular.',
    proteinLow: 'Proteína abaixo de 95% por 2 dias seguidos compromete síntese proteica.',
  },
};

export function useAlerts({ date, totalConsumed }: UseAlertsParams) {
  const { config, dailyTargets, thresholds, isTrainingDay } = useUserConfiguration();

  const alerts = useMemo<Alert[]>(() => {
    if (!config || !dailyTargets || !thresholds) return [];

    const alertList: Alert[] = [];
    const phase = config.goal;
    const trainingDay = isTrainingDay(parseLocalDate(date));

    // Calculate ratios
    const carbsRatio = dailyTargets.carbs > 0 ? totalConsumed.carbs / dailyTargets.carbs : 0;
    const proteinRatio = dailyTargets.protein > 0 ? totalConsumed.protein / dailyTargets.protein : 0;
    const caloriesRatio = dailyTargets.calories > 0 ? totalConsumed.calories / dailyTargets.calories : 0;

    // Carbs low alert (more critical on training days)
    if (carbsRatio < thresholds.carbsLow && carbsRatio > 0) {
      alertList.push({
        id: 'carbs_low',
        type: trainingDay ? 'training_day_carbs' : 'carbs_low',
        level: trainingDay ? 'danger' : 'warning',
        title: trainingDay ? '⚠️ Carboidratos Baixos em Dia de Treino' : '⚠️ Carboidratos Abaixo do Planejado',
        message: PHASE_MESSAGES[phase].carbsLow,
        value: carbsRatio * 100,
        threshold: thresholds.carbsLow * 100,
      });
    }

    // Protein low alert
    if (proteinRatio < thresholds.proteinLow && proteinRatio > 0) {
      alertList.push({
        id: 'protein_low',
        type: 'protein_low',
        level: phase === 'CUT' ? 'danger' : 'warning',
        title: '⚠️ Proteína Abaixo do Planejado',
        message: PHASE_MESSAGES[phase].proteinLow,
        value: proteinRatio * 100,
        threshold: thresholds.proteinLow * 100,
      });
    }

    // Calories low alert
    if (caloriesRatio < thresholds.caloriesLow && caloriesRatio > 0) {
      alertList.push({
        id: 'calories_low',
        type: 'calories_low',
        level: 'warning',
        title: '⚠️ Calorias Abaixo do Planejado',
        message: phase === 'GANHO' 
          ? 'Déficit calórico impede ganhos de massa.'
          : 'Déficit muito grande pode comprometer metabolismo e energia.',
        value: caloriesRatio * 100,
        threshold: thresholds.caloriesLow * 100,
      });
    }

    // Calories high alert
    if (caloriesRatio > thresholds.caloriesHigh) {
      alertList.push({
        id: 'calories_high',
        type: 'calories_high',
        level: phase === 'CUT' ? 'danger' : 'warning',
        title: '⚠️ Calorias Acima do Planejado',
        message: phase === 'CUT'
          ? 'Excesso calórico compromete o déficit necessário para perda de gordura.'
          : 'Superávit excessivo pode resultar em ganho de gordura.',
        value: caloriesRatio * 100,
        threshold: thresholds.caloriesHigh * 100,
      });
    }

    return alertList;
  }, [config, dailyTargets, thresholds, totalConsumed, date, isTrainingDay]);

  // Get status for each macro (for traffic light display)
  const getMacroStatus = (consumed: number, planned: number): MacroStatus => {
    if (planned === 0) return { level: 'ok', label: '-', ratio: 0 };
    
    const ratio = consumed / planned;
    
    if (ratio >= 0.9 && ratio <= 1.1) {
      return { level: 'ok', label: 'OK', ratio };
    }
    if ((ratio >= 0.7 && ratio < 0.9) || (ratio > 1.1 && ratio <= 1.2)) {
      return { level: 'warning', label: 'Atenção', ratio };
    }
    return { level: 'danger', label: 'Fora', ratio };
  };

  const macroStatuses = useMemo(() => {
    if (!dailyTargets) return null;
    
    return {
      protein: getMacroStatus(totalConsumed.protein, dailyTargets.protein),
      carbs: getMacroStatus(totalConsumed.carbs, dailyTargets.carbs),
      fat: getMacroStatus(totalConsumed.fat, dailyTargets.fat),
      calories: getMacroStatus(totalConsumed.calories, dailyTargets.calories),
    };
  }, [totalConsumed, dailyTargets]);

  // Overall status (worst of all statuses)
  const overallStatus = useMemo<AlertLevel>(() => {
    if (alerts.some(a => a.level === 'danger')) return 'danger';
    if (alerts.some(a => a.level === 'warning')) return 'warning';
    return 'ok';
  }, [alerts]);

  return {
    alerts,
    macroStatuses,
    overallStatus,
    isTrainingDay: isTrainingDay(new Date(date)),
  };
}
