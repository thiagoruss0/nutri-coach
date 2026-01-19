import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';
import { useEffect, useRef, useState, useMemo } from 'react';

const log = createLogger('DailyWeight');

interface WeightRecord {
  weight: number;
  date: string;
}

export interface SyncInfo {
  lastSyncedAt: string | null;
  syncSource: 'evolution' | 'bioimpedance' | 'manual' | null;
  currentConfigWeight: number | null;
  isOutOfSync: boolean;
}

interface UseDailyWeightReturn {
  selectedDateRecord: WeightRecord | null;
  lastRecord: WeightRecord | null;
  weekAgoRecord: WeightRecord | null;
  last7DaysData: WeightRecord[];
  weeklyChange: number | null;
  distanceToGoal: number | null;
  hasLoggedSelectedDate: boolean;
  saveWeight: (weight: number) => Promise<void>;
  isSaving: boolean;
  isLoading: boolean;
  syncInfo: SyncInfo;
  forceSync: () => Promise<void>;
  isSyncing: boolean;
}

export function useDailyWeight(selectedDate?: string): UseDailyWeightReturn {
  const { user } = useAuth();
  const { config, syncCurrentWeight, forceSyncWeight } = useUserConfiguration();
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const targetDate = selectedDate || today;
  const [isSyncing, setIsSyncing] = useState(false);

  // Query: Registro da data selecionada
  const { data: selectedDateRecord, isLoading: loadingSelected } = useQuery({
    queryKey: ['weight-selected', user?.id, targetDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, date')
        .eq('user_id', user!.id)
        .eq('date', targetDate)
        .maybeSingle();
      
      if (error) throw error;
      return data as WeightRecord | null;
    },
    enabled: !!user?.id,
  });

  // Query: Último registro
  const { data: lastRecord, isLoading: loadingLast } = useQuery({
    queryKey: ['weight-last', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, date')
        .eq('user_id', user!.id)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as WeightRecord | null;
    },
    enabled: !!user?.id,
  });

  // Query: Registro de ~7 dias atrás (busca entre 5 e 10 dias para maior precisão)
  const { data: weekAgoRecord } = useQuery({
    queryKey: ['weight-week-ago', user?.id],
    queryFn: async () => {
      const fiveDaysAgo = format(subDays(new Date(), 5), 'yyyy-MM-dd');
      const tenDaysAgo = format(subDays(new Date(), 10), 'yyyy-MM-dd');
      
      // Buscar registro entre 5 e 10 dias atrás (mais próximo de 7 dias)
      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, date')
        .eq('user_id', user!.id)
        .gte('date', tenDaysAgo)
        .lte('date', fiveDaysAgo)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      
      // Fallback: se não encontrar na janela, buscar qualquer registro anterior
      if (!data) {
        const { data: fallback, error: fallbackError } = await supabase
          .from('body_evolution')
          .select('weight, date')
          .eq('user_id', user!.id)
          .lt('date', fiveDaysAgo)
          .order('date', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (fallbackError) throw fallbackError;
        return fallback as WeightRecord | null;
      }
      
      return data as WeightRecord | null;
    },
    enabled: !!user?.id,
  });

  // Query: Últimos 7 dias de dados para sparkline
  const { data: last7DaysData = [] } = useQuery({
    queryKey: ['weight-last-7-days', user?.id],
    queryFn: async () => {
      const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('body_evolution')
        .select('weight, date')
        .eq('user_id', user!.id)
        .gte('date', sevenDaysAgo)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return (data as WeightRecord[]) || [];
    },
    enabled: !!user?.id,
  });

  // Mutation: Salvar peso na data selecionada
  const saveMutation = useMutation({
    mutationFn: async (weight: number) => {
      if (!user) throw new Error('Usuário não autenticado');

      // Upsert no body_evolution (inserir ou atualizar na data selecionada)
      const { error } = await supabase
        .from('body_evolution')
        .upsert(
          {
            user_id: user.id,
            date: targetDate,
            weight,
          },
          { onConflict: 'user_id,date' }
        );

      if (error) throw error;

      // Buscar o registro mais recente para comparar
      const { data: latestRecord } = await supabase
        .from('body_evolution')
        .select('date, weight')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(1)
        .single();

      // Sincronizar current_weight SOMENTE se o registro salvo for o mais recente
      if (latestRecord && latestRecord.date === targetDate) {
        await syncCurrentWeight(weight, targetDate, 'evolution');
      }
    },
    onSuccess: () => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['weight-selected'] });
      queryClient.invalidateQueries({ queryKey: ['weight-last'] });
      queryClient.invalidateQueries({ queryKey: ['weight-week-ago'] });
      queryClient.invalidateQueries({ queryKey: ['weight-last-7-days'] });
      queryClient.invalidateQueries({ queryKey: ['last-weight-record'] });
      queryClient.invalidateQueries({ queryKey: ['body-evolution'] });
      // Invalidar user-configuration para sincronizar peso em todos os componentes
      queryClient.invalidateQueries({ queryKey: ['user-configuration'] });
      toast.success('Peso registrado com sucesso!');
    },
    onError: (error) => {
      log.error('Error saving weight:', error);
      toast.error('Erro ao salvar peso');
    },
  });

  // Cálculos derivados
  const currentWeight = selectedDateRecord?.weight ?? lastRecord?.weight;
  
  const weeklyChange = currentWeight && weekAgoRecord
    ? Number((currentWeight - weekAgoRecord.weight).toFixed(1))
    : null;

  const distanceToGoal = config?.target_weight && currentWeight
    ? Number((config.target_weight - currentWeight).toFixed(1))
    : null;

  // Hook de sincronização inicial - garante que current_weight esteja atualizado
  const hasSyncedRef = useRef(false);
  useEffect(() => {
    const syncInitialWeight = async () => {
      if (!lastRecord || !config || hasSyncedRef.current) return;
      
      // Se o último registro for diferente do config.current_weight, sincronizar
      if (lastRecord.weight !== config.current_weight) {
        log.debug('Sincronizando current_weight inicial:', {
          lastRecordWeight: lastRecord.weight,
          configWeight: config.current_weight,
          lastRecordDate: lastRecord.date,
        });
        hasSyncedRef.current = true;
        await syncCurrentWeight(lastRecord.weight, lastRecord.date, 'evolution');
      }
    };
    
    syncInitialWeight();
  }, [lastRecord?.weight, lastRecord?.date, config?.current_weight, syncCurrentWeight]);

  // Sync info for UI display
  const syncInfo = useMemo<SyncInfo>(() => ({
    lastSyncedAt: config?.weight_synced_at || null,
    syncSource: config?.weight_source || null,
    currentConfigWeight: config?.current_weight || null,
    isOutOfSync: lastRecord ? lastRecord.weight !== config?.current_weight : false,
  }), [config?.weight_synced_at, config?.weight_source, config?.current_weight, lastRecord?.weight]);

  // Force sync function
  const forceSync = async () => {
    if (!lastRecord || !forceSyncWeight) return;
    
    setIsSyncing(true);
    try {
      await forceSyncWeight(lastRecord.weight, lastRecord.date, 'evolution');
    } finally {
      setIsSyncing(false);
    }
  };

  return {
    selectedDateRecord,
    lastRecord,
    weekAgoRecord,
    last7DaysData,
    weeklyChange,
    distanceToGoal,
    hasLoggedSelectedDate: !!selectedDateRecord,
    saveWeight: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    isLoading: loadingSelected || loadingLast,
    syncInfo,
    forceSync,
    isSyncing,
  };
}
