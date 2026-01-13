import { useState, useEffect, useCallback } from 'react';
import { createLogger } from '@/utils/logger';
import { useTimeout } from '@/hooks/useTimeout';

const log = createLogger('NetworkStatus');

export interface NetworkStatus {
  isOnline: boolean;
  wasOffline: boolean;
  lastOnlineAt: Date | null;
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(() => 
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [wasOffline, setWasOffline] = useState(false);
  const [lastOnlineAt, setLastOnlineAt] = useState<Date | null>(null);

  const [clearWasOffline, setClearWasOffline] = useState(false);

  const handleOnline = useCallback(() => {
    log.log('Online');
    setIsOnline(true);
    setLastOnlineAt(new Date());
    if (wasOffline) {
      // Trigger the timeout to clear wasOffline
      setClearWasOffline(true);
    }
  }, [wasOffline]);

  // Keep wasOffline true for a moment so UI can show "reconnected" message
  useTimeout(() => {
    setWasOffline(false);
    setClearWasOffline(false);
  }, clearWasOffline ? 3000 : null);

  const handleOffline = useCallback(() => {
    log.log('Offline');
    setIsOnline(false);
    setWasOffline(true);
  }, []);

  useEffect(() => {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline]);

  return { 
    isOnline, 
    wasOffline, 
    lastOnlineAt,
  };
}
