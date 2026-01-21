import { useRef, useCallback } from 'react';
import { Camera, Upload, X, Loader2, Scan, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ExtractedNutritionData } from '../hooks/useNutritionScanner';

interface NutritionLabelScannerProps {
  isCapturing: boolean;
  isAnalyzing: boolean;
  capturedImage: string | null;
  extractedData: ExtractedNutritionData | null;
  error: string | null;
  onCapture: (file: File) => Promise<void>;
  onAnalyze: () => Promise<boolean>;
  onClear: () => void;
  onUseData: (data: ExtractedNutritionData) => void;
  onCancel: () => void;
}

export function NutritionLabelScanner({
  isCapturing,
  isAnalyzing,
  capturedImage,
  extractedData,
  error,
  onCapture,
  onAnalyze,
  onClear,
  onUseData,
  onCancel,
}: NutritionLabelScannerProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onCapture(file);
    }
    // Reset input value to allow selecting same file again
    e.target.value = '';
  }, [onCapture]);

  const handleAnalyzeClick = useCallback(async () => {
    const success = await onAnalyze();
    // Data will be in extractedData state if successful
  }, [onAnalyze]);

  const getConfidenceBadge = (confidence: 'high' | 'medium' | 'low') => {
    const config = {
      high: { label: 'Alta confiança', variant: 'default' as const, className: 'bg-green-500' },
      medium: { label: 'Média confiança', variant: 'secondary' as const, className: 'bg-yellow-500' },
      low: { label: 'Baixa confiança', variant: 'destructive' as const, className: 'bg-red-500' },
    };
    return config[confidence];
  };

  // Show extracted data for review
  if (extractedData) {
    const confidence = getConfidenceBadge(extractedData.confidence);
    
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="font-medium">Dados Extraídos</span>
          </div>
          <Badge className={confidence.className}>{confidence.label}</Badge>
        </div>

        <Card className="p-4 space-y-3">
          {extractedData.name && (
            <div>
              <span className="text-sm text-muted-foreground">Produto</span>
              <p className="font-medium">{extractedData.name}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Porção</span>
              <p className="font-medium">{extractedData.serving_size}{extractedData.serving_unit}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Calorias</span>
              <p className="font-medium">{extractedData.calories} kcal</p>
            </div>
            <div>
              <span className="text-muted-foreground">Proteínas</span>
              <p className="font-medium">{extractedData.protein_grams}g</p>
            </div>
            <div>
              <span className="text-muted-foreground">Carboidratos</span>
              <p className="font-medium">{extractedData.carbs_grams}g</p>
            </div>
            <div>
              <span className="text-muted-foreground">Gorduras</span>
              <p className="font-medium">{extractedData.fat_grams}g</p>
            </div>
            {extractedData.fiber_grams !== null && (
              <div>
                <span className="text-muted-foreground">Fibras</span>
                <p className="font-medium">{extractedData.fiber_grams}g</p>
              </div>
            )}
          </div>
        </Card>

        {extractedData.confidence !== 'high' && (
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <AlertCircle className="h-4 w-4" />
            Revise os valores antes de confirmar
          </p>
        )}

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClear}>
            Escanear Novamente
          </Button>
          <Button className="flex-1" onClick={() => onUseData(extractedData)}>
            Usar Estes Dados
          </Button>
        </div>
      </div>
    );
  }

  // Show captured image waiting for analysis
  if (capturedImage) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-medium">Imagem Capturada</span>
          <Button variant="ghost" size="icon" onClick={onClear}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-muted">
          <img
            src={`data:image/jpeg;base64,${capturedImage}`}
            alt="Tabela nutricional"
            className="w-full h-full object-contain"
          />
          {isAnalyzing && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
              <div className="text-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                <p className="text-sm font-medium">Analisando tabela...</p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="text-sm text-destructive flex items-center gap-1">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onCancel}>
            Cancelar
          </Button>
          <Button 
            className="flex-1" 
            onClick={handleAnalyzeClick}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <Scan className="h-4 w-4 mr-2" />
                Analisar com IA
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // Initial state - capture options
  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <Scan className="h-10 w-10 mx-auto text-primary" />
        <h3 className="font-medium">Escanear Tabela Nutricional</h3>
        <p className="text-sm text-muted-foreground">
          Tire uma foto da tabela nutricional e a IA vai extrair os dados automaticamente
        </p>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          className="h-20 flex-col gap-2"
          onClick={() => cameraInputRef.current?.click()}
          disabled={isCapturing}
        >
          <Camera className="h-6 w-6" />
          <span className="text-sm">Câmera</span>
        </Button>
        <Button
          variant="outline"
          className="h-20 flex-col gap-2"
          onClick={() => galleryInputRef.current?.click()}
          disabled={isCapturing}
        >
          <Upload className="h-6 w-6" />
          <span className="text-sm">Galeria</span>
        </Button>
      </div>

      <div className="text-xs text-muted-foreground space-y-1">
        <p>💡 <strong>Dicas para melhor leitura:</strong></p>
        <ul className="list-disc list-inside space-y-0.5 pl-2">
          <li>Boa iluminação, sem sombras</li>
          <li>Tabela inteira visível na foto</li>
          <li>Foco nítido nos números</li>
        </ul>
      </div>

      {error && (
        <p className="text-sm text-destructive flex items-center gap-1">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}

      <Button variant="ghost" className="w-full" onClick={onCancel}>
        Voltar
      </Button>
    </div>
  );
}
