import { useState, useEffect, useCallback } from 'react';
import { syncQueue, SyncQueueState, QueuedOperation } from '@/lib/syncQueue';
import { useNetworkStatus } from './useNetworkStatus';

export function useSyncQueue() {
  const { isOnline, wasOffline } = useNetworkStatus();
  const [state, setState] = useState<SyncQueueState>(syncQueue.getState());

  useEffect(() => {
    const unsubscribe = syncQueue.subscribe(setState);
    return unsubscribe;
  }, []);

  // Process queue when coming back online
  useEffect(() => {
    if (isOnline && state.pendingCount > 0) {
      syncQueue.processQueue();
    }
  }, [isOnline, state.pendingCount]);

  const enqueue = useCallback((
    operation: Omit<QueuedOperation, 'id' | 'timestamp' | 'retryCount'>
  ) => {
    return syncQueue.enqueue(operation);
  }, []);

  const retryFailed = useCallback(() => {
    syncQueue.retryFailedOperations();
  }, []);

  const getFailedCount = useCallback(() => {
    return syncQueue.getFailedOperations().length;
  }, []);

  return {
    isOnline,
    wasOffline,
    pendingCount: state.pendingCount,
    isSyncing: state.isSyncing,
    lastError: state.lastError,
    enqueue,
    retryFailed,
    getFailedCount,
  };
}
