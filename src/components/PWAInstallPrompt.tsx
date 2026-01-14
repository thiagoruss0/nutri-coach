import { useState } from 'react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/ui/button';
import { Download, X } from 'lucide-react';

export function PWAInstallPrompt() {
  const { canInstall, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  // Don't show if dismissed or can't install
  if (!canInstall || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 
                    bg-card border border-border rounded-lg shadow-lg p-4 z-50
                    animate-in slide-in-from-bottom-4">
      <button 
        onClick={() => setDismissed(true)}
        className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
        aria-label="Fechar"
      >
        <X className="h-4 w-4" />
      </button>
      
      <div className="flex items-start gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Download className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-sm">Instalar NutriSuit</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Instale o app para acesso rápido e uso offline
          </p>
          <Button 
            size="sm" 
            className="mt-3 w-full"
            onClick={install}
          >
            Instalar App
          </Button>
        </div>
      </div>
    </div>
  );
}
