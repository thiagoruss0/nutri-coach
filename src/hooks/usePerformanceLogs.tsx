import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { syncQueue } from '@/lib/syncQueue';
import { createLogger } from '@/utils/logger';

const logger = createLogger('PerformanceLogs');

export interface PerformanceLog {
  id: string;
  user_id: string;
  date: string;
  strength_level: number;
  fatigue_level: number;
  notes?: string | null;
  created_at: string;
}

const CACHE_PREFIX = 'perf_log_cache_';

function getCacheKey(userId: string, date: string): string {
  return `${CACHE_PREFIX}${userId}_${date}`;
}

function loadFromCache(userId: string, date: string): PerformanceLog | null {
  try {
    const cached = localStorage.getItem(getCacheKey(userId, date));
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

function saveToCache(userId: string, date: string, logEntry: PerformanceLog | null) {
  try {
    if (logEntry) {
      localStorage.setItem(getCacheKey(userId, date), JSON.stringify(logEntry));
    } else {
      localStorage.removeItem(getCacheKey(userId, date));
    }
  } catch (e) {
    logger.error('Error saving to cache:', e);
  }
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

  // Load from cache first
  useEffect(() => {
    if (!user) {
      setLog(null);
      setLoading(false);
      return;
    }

    // Load cached data immediately
    const cached = loadFromCache(user.id, date);
    if (cached) {
      setLog(cached);
    }
  }, [user, date]);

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
        const fetchedLog = data as PerformanceLog | null;
        setLog(fetchedLog);
        saveToCache(user.id, date, fetchedLog);
      }
    } catch (err) {
      if (isAbortError(err)) return;
      logger.error('Error fetching performance log:', err);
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

    const tempId = `temp_${Date.now()}`;
    const logData = {
      user_id: user.id,
      date,
      strength_level: strengthLevel,
      fatigue_level: fatigueLevel,
      notes: notes || null,
    };

    // 1. Optimistic update
    const optimisticLog: PerformanceLog = {
      id: tempId,
      ...logData,
      created_at: new Date().toISOString(),
    };
    
    if (isMountedRef.current) {
      setLog(optimisticLog);
      saveToCache(user.id, date, optimisticLog);
    }

    // 2. Enqueue for sync
    syncQueue.enqueue({
      type: 'upsert',
      table: 'performance_logs',
      data: logData,
      onConflict: 'user_id,date',
      maxRetries: 5,
    });

    return optimisticLog;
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
      logger.error('Error fetching weekly performance logs:', err);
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
