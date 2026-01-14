import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export function PWAUpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (r) {
        // Check for updates every hour
        setInterval(() => r.update(), 60 * 60 * 1000);
      }
    },
  });

  useEffect(() => {
    if (needRefresh) {
      toast(
        <div className="flex items-center gap-3">
          <RefreshCw className="h-5 w-5 text-primary" />
          <div className="flex-1">
            <p className="font-medium">Atualização Disponível</p>
            <p className="text-sm text-muted-foreground">
              Nova versão do NutriSuit está pronta.
            </p>
          </div>
          <Button size="sm" onClick={() => updateServiceWorker(true)}>
            Atualizar
          </Button>
        </div>,
        { duration: Infinity, id: 'pwa-update' }
      );
    }
  }, [needRefresh, updateServiceWorker]);

  return null;
}
