import { useSyncQueue } from '@/hooks/useSyncQueue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { WifiOff, Cloud, CloudOff, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function OfflineIndicator() {
  const { 
    isOnline, 
    wasOffline, 
    pendingCount, 
    isSyncing, 
    lastError,
    retryFailed,
    getFailedCount,
  } = useSyncQueue();

  const failedCount = getFailedCount();

  // Nothing to show if online with no pending operations
  if (isOnline && pendingCount === 0 && !isSyncing && !wasOffline && failedCount === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-auto z-50 flex flex-col gap-2">
      {/* Offline indicator */}
      {!isOnline && (
        <Badge 
          variant="destructive" 
          className="flex items-center gap-2 py-2 px-3 text-sm shadow-lg"
        >
          <WifiOff className="h-4 w-4" />
          <span>Sem conexão</span>
          {pendingCount > 0 && (
            <span className="ml-1 opacity-80">
              ({pendingCount} pendente{pendingCount > 1 ? 's' : ''})
            </span>
          )}
        </Badge>
      )}

      {/* Syncing indicator */}
      {isOnline && isSyncing && (
        <Badge 
          variant="secondary" 
          className="flex items-center gap-2 py-2 px-3 text-sm shadow-lg animate-pulse"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Sincronizando...</span>
        </Badge>
      )}

      {/* Pending operations when online */}
      {isOnline && !isSyncing && pendingCount > 0 && (
        <Badge 
          variant="secondary" 
          className="flex items-center gap-2 py-2 px-3 text-sm shadow-lg"
        >
          <Cloud className="h-4 w-4" />
          <span>{pendingCount} pendente{pendingCount > 1 ? 's' : ''}</span>
        </Badge>
      )}

      {/* Reconnected notification */}
      {isOnline && wasOffline && pendingCount === 0 && !isSyncing && (
        <Badge 
          variant="default" 
          className={cn(
            "flex items-center gap-2 py-2 px-3 text-sm shadow-lg",
            "bg-green-600 hover:bg-green-700"
          )}
        >
          <CheckCircle className="h-4 w-4" />
          <span>Conexão restaurada</span>
        </Badge>
      )}

      {/* Failed operations */}
      {failedCount > 0 && (
        <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/20 rounded-md p-2">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <span className="text-sm text-destructive">
            {failedCount} operação(ões) falhou(aram)
          </span>
          <Button 
            size="sm" 
            variant="outline" 
            className="h-7 text-xs"
            onClick={retryFailed}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Last error */}
      {lastError && !failedCount && (
        <Badge 
          variant="destructive" 
          className="flex items-center gap-2 py-2 px-3 text-sm shadow-lg"
        >
          <CloudOff className="h-4 w-4" />
          <span>{lastError}</span>
        </Badge>
      )}
    </div>
  );
}
