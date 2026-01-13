import { useState, useEffect, useCallback } from 'react';
import { createLogger } from '@/utils/logger';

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

  const handleOnline = useCallback(() => {
    log.log('Online');
    setIsOnline(true);
    setLastOnlineAt(new Date());
    if (wasOffline) {
      // Keep wasOffline true for a moment so UI can show "reconnected" message
      setTimeout(() => setWasOffline(false), 3000);
    }
  }, [wasOffline]);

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
