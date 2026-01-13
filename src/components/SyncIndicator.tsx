import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTimeout } from '@/hooks/useTimeout';

interface SyncIndicatorProps {
  isSyncing: boolean;
  pendingCount: number;
  lastSaveStatus: 'idle' | 'success' | 'error';
}

export function SyncIndicator({ isSyncing, pendingCount, lastSaveStatus }: SyncIndicatorProps) {
  const [showSuccess, setShowSuccess] = useState(false);

  const shouldShowSuccess = lastSaveStatus === 'success' && !isSyncing && pendingCount === 0;

  // Show "Salvo" when conditions are met
  useEffect(() => {
    if (shouldShowSuccess) {
      setShowSuccess(true);
    }
  }, [shouldShowSuccess]);

  // Auto-hide after 2 seconds
  useTimeout(() => setShowSuccess(false), showSuccess ? 2000 : null);

  // Syncing state - highest priority
  if (isSyncing) {
    return (
      <Badge 
        variant="secondary" 
        className={cn(
          "gap-1.5 px-3 py-1.5 text-sm font-medium",
          "bg-primary/10 text-primary border-primary/20",
          "animate-fade-in"
        )}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Sincronizando...
      </Badge>
    );
  }

  // Pending changes
  if (pendingCount > 0) {
    return (
      <Badge 
        variant="outline" 
        className={cn(
          "gap-1.5 px-3 py-1.5 text-sm font-medium",
          "border-warning/50 text-warning bg-warning/10",
          "animate-fade-in"
        )}
      >
        <Circle className="w-2.5 h-2.5 fill-current animate-pulse" />
        {pendingCount} pendente{pendingCount > 1 ? 's' : ''}
      </Badge>
    );
  }

  // Success state - fades out
  if (showSuccess) {
    return (
      <Badge 
        variant="outline" 
        className={cn(
          "gap-1.5 px-3 py-1.5 text-sm font-medium",
          "border-success/50 text-success bg-success/10",
          "animate-fade-in"
        )}
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Salvo
      </Badge>
    );
  }

  // Error state
  if (lastSaveStatus === 'error') {
    return (
      <Badge 
        variant="destructive" 
        className={cn(
          "gap-1.5 px-3 py-1.5 text-sm font-medium",
          "animate-fade-in"
        )}
      >
        <XCircle className="w-3.5 h-3.5" />
        Erro ao salvar
      </Badge>
    );
  }

  // Idle - nothing to show
  return null;
}
