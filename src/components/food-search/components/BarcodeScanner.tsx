import { useEffect, useState } from 'react';
import { Barcode, Camera, Search, AlertCircle, Check, Loader2, X, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useBarcodeScanner, BarcodeProduct } from '../hooks/useBarcodeScanner';

interface BarcodeScannerProps {
  onProductFound: (product: BarcodeProduct) => void | Promise<void>;
  onNotFound: (barcode: string) => void;
  onCancel: () => void;
}

export function BarcodeScanner({ onProductFound, onNotFound, onCancel }: BarcodeScannerProps) {
  const {
    isScanning,
    isSearching,
    detectedCode,
    foundProduct,
    error,
    scannerRef,
    startScanner,
    stopScanner,
    searchByCode,
    reset,
  } = useBarcodeScanner();

  const [manualCode, setManualCode] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Auto-start scanner on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      startScanner();
    }, 100);
    
    return () => {
      clearTimeout(timer);
      stopScanner();
    };
  }, [startScanner, stopScanner]);

  const handleManualSearch = () => {
    if (manualCode.trim()) {
      searchByCode(manualCode.trim());
    }
  };

  const handleUseProduct = async () => {
    if (foundProduct && !isSaving) {
      setIsSaving(true);
      try {
        await onProductFound(foundProduct);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleNotFound = () => {
    if (detectedCode) {
      onNotFound(detectedCode);
    }
  };

  const handleCancel = () => {
    stopScanner();
    onCancel();
  };

  // Product found - show preview
  if (foundProduct) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium flex items-center gap-2">
            <Check className="h-5 w-5 text-green-500" />
            Produto Encontrado
          </h3>
          <Badge variant="secondary" className="text-xs">
            {foundProduct.source === 'local' ? 'Banco Local' : 'Open Food Facts'}
          </Badge>
        </div>

        <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
          <div className="flex items-start gap-3">
            {foundProduct.image_url && (
              <img 
                src={foundProduct.image_url} 
                alt={foundProduct.name}
                className="w-16 h-16 object-contain rounded border bg-white"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{foundProduct.name}</p>
              {foundProduct.brand && (
                <p className="text-sm text-muted-foreground">{foundProduct.brand}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Código: {foundProduct.barcode}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-sm">
            <div className="p-2 rounded bg-background">
              <p className="font-semibold text-primary">{foundProduct.calories}</p>
              <p className="text-xs text-muted-foreground">kcal</p>
            </div>
            <div className="p-2 rounded bg-background">
              <p className="font-semibold text-blue-500">{foundProduct.protein_grams}g</p>
              <p className="text-xs text-muted-foreground">Prot</p>
            </div>
            <div className="p-2 rounded bg-background">
              <p className="font-semibold text-amber-500">{foundProduct.carbs_grams}g</p>
              <p className="text-xs text-muted-foreground">Carb</p>
            </div>
            <div className="p-2 rounded bg-background">
              <p className="font-semibold text-red-500">{foundProduct.fat_grams}g</p>
              <p className="text-xs text-muted-foreground">Gord</p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Valores por 100{foundProduct.serving_unit}
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={reset} disabled={isSaving}>
            Escanear Outro
          </Button>
          <Button className="flex-1" onClick={handleUseProduct} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              'Usar Este Produto'
            )}
          </Button>
        </div>
      </div>
    );
  }

  // Error state with not found
  if (error && detectedCode) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>

        <p className="text-sm text-center text-muted-foreground">
          Código escaneado: <span className="font-mono">{detectedCode}</span>
        </p>

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={reset}>
            Tentar Novamente
          </Button>
          <Button className="flex-1" onClick={handleNotFound}>
            Criar Manualmente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Scanner viewfinder */}
      <div className="relative">
        <div 
          ref={scannerRef}
          className="w-full aspect-[4/3] bg-black rounded-lg overflow-hidden"
        />
        
        {/* Overlay with scan line animation */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-64 h-24 border-2 border-primary rounded-lg relative overflow-hidden">
              <div className="absolute inset-x-0 h-0.5 bg-primary animate-pulse" 
                   style={{ 
                     animation: 'scan 2s ease-in-out infinite',
                     top: '50%',
                   }} 
              />
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {isSearching && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg">
            <div className="text-center text-white">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-sm">Buscando produto...</p>
            </div>
          </div>
        )}

        {/* Not scanning overlay */}
        {!isScanning && !isSearching && (
          <div className="absolute inset-0 bg-muted/90 flex items-center justify-center rounded-lg">
            <div className="text-center space-y-2">
              <Camera className="h-8 w-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Câmera não disponível
              </p>
              <Button size="sm" onClick={startScanner}>
                <ScanLine className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && !detectedCode && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Scanning tips */}
      {isScanning && (
        <p className="text-xs text-center text-muted-foreground">
          Posicione o código de barras dentro da área marcada
        </p>
      )}

      {/* Manual input */}
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Ou digite o código manualmente:
        </p>
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Ex: 7891234567890"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
            className="font-mono"
            maxLength={14}
          />
          <Button 
            onClick={handleManualSearch} 
            disabled={!manualCode.trim() || isSearching}
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Cancel button */}
      <Button variant="ghost" className="w-full" onClick={handleCancel}>
        <X className="h-4 w-4 mr-2" />
        Cancelar
      </Button>

      <style>{`
        @keyframes scan {
          0%, 100% { transform: translateY(-20px); }
          50% { transform: translateY(20px); }
        }
      `}</style>
    </div>
  );
}
