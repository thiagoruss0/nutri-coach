import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface PerformanceLog {
  id: string;
  user_id: string;
  date: string;
  strength_level: number;
  fatigue_level: number;
  notes?: string | null;
  created_at: string;
}

const isAbortError = (err: unknown): boolean => {
  const message = (err as Error)?.message || '';
  return message.toLowerCase().includes('abort');
};

export function usePerformanceLogs(date: string) {
  const { user } = useAuth();
  const [log, setLog] = useState<PerformanceLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchLog = useCallback(async () => {
    if (!user) {
      if (isMountedRef.current) setLoading(false);
      return;
    }

    if (isMountedRef.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const { data, error: fetchError } = await supabase
        .from('performance_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .maybeSingle();

      if (fetchError) {
        if (isAbortError(fetchError)) return;
        throw fetchError;
      }
      
      if (isMountedRef.current) {
        setLog(data as PerformanceLog | null);
      }
    } catch (err) {
      if (isAbortError(err)) return;
      console.error('Error fetching performance log:', err);
      if (isMountedRef.current) {
        setError(err as Error);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [user, date]);

  useEffect(() => {
    fetchLog();
  }, [fetchLog]);

  const upsertLog = async (strengthLevel: number, fatigueLevel: number, notes?: string) => {
    if (!user) return;

    try {
      const { data, error: upsertError } = await supabase
        .from('performance_logs')
        .upsert(
          {
            user_id: user.id,
            date,
            strength_level: strengthLevel,
            fatigue_level: fatigueLevel,
            notes: notes || null,
          },
          {
            onConflict: 'user_id,date',
          }
        )
        .select()
        .single();

      if (upsertError) {
        if (isAbortError(upsertError)) return;
        throw upsertError;
      }
      
      if (isMountedRef.current) {
        setLog(data as PerformanceLog);
      }
      return data;
    } catch (err) {
      if (isAbortError(err)) return;
      console.error('Error upserting performance log:', err);
      if (isMountedRef.current) {
        setError(err as Error);
      }
      throw err;
    }
  };

  return {
    log,
    loading,
    error,
    upsertLog,
    refetch: fetchLog,
  };
}

export function useWeeklyPerformanceLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<PerformanceLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const today = new Date();
      const oneWeekAgo = new Date(today);
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const { data, error } = await supabase
        .from('performance_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', oneWeekAgo.toISOString().split('T')[0])
        .order('date', { ascending: false });

      if (error) throw error;
      setLogs((data || []) as PerformanceLog[]);
    } catch (err) {
      console.error('Error fetching weekly performance logs:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const avgStrength = logs.length > 0
    ? logs.reduce((sum, l) => sum + l.strength_level, 0) / logs.length
    : null;

  const avgFatigue = logs.length > 0
    ? logs.reduce((sum, l) => sum + l.fatigue_level, 0) / logs.length
    : null;

  return {
    logs,
    avgStrength,
    avgFatigue,
    loading,
    refetch: fetchLogs,
  };
}
