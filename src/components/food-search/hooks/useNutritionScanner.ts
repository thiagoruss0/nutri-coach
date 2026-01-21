import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';

const log = createLogger('NutritionScanner');

export interface ExtractedNutritionData {
  name: string | null;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams: number | null;
  sodium_mg: number | null;
  confidence: 'high' | 'medium' | 'low';
}

interface UseNutritionScannerReturn {
  // State
  isCapturing: boolean;
  isAnalyzing: boolean;
  capturedImage: string | null;
  extractedData: ExtractedNutritionData | null;
  error: string | null;
  
  // Actions
  captureImage: (file: File) => Promise<void>;
  analyzeImage: () => Promise<boolean>;
  clearCapture: () => void;
  reset: () => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function useNutritionScanner(): UseNutritionScannerReturn {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedMimeType, setCapturedMimeType] = useState<string>('image/jpeg');
  const [extractedData, setExtractedData] = useState<ExtractedNutritionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const captureImage = useCallback(async (file: File) => {
    setError(null);
    setIsCapturing(true);

    try {
      // Validate file type
      if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error('Formato não suportado. Use JPG, PNG ou WebP.');
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        throw new Error('Imagem muito grande. Máximo 5MB.');
      }

      // Convert to base64
      const base64 = await fileToBase64(file);
      setCapturedImage(base64);
      setCapturedMimeType(file.type);
      setExtractedData(null);
      
      log.log('Image captured successfully', { type: file.type, size: file.size });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao capturar imagem';
      setError(message);
      toast.error(message);
      log.error('Image capture failed:', err);
    } finally {
      setIsCapturing(false);
    }
  }, []);

  const analyzeImage = useCallback(async (): Promise<boolean> => {
    if (!capturedImage) {
      setError('Nenhuma imagem capturada');
      return false;
    }

    setError(null);
    setIsAnalyzing(true);

    try {
      log.log('Starting nutrition label analysis...');

      const { data, error: fnError } = await supabase.functions.invoke('analyze-nutrition-label', {
        body: {
          imageBase64: capturedImage,
          mimeType: capturedMimeType,
        },
      });

      if (fnError) {
        throw fnError;
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Falha na análise');
      }

      setExtractedData(data.data);
      log.log('Analysis successful:', data.data);

      // Show confidence-based feedback
      const confidence = data.data.confidence;
      if (confidence === 'high') {
        toast.success('Dados extraídos com sucesso!');
      } else if (confidence === 'medium') {
        toast.success('Dados extraídos. Verifique os valores.');
      } else {
        toast.warning('Leitura com baixa confiança. Revise cuidadosamente.');
      }

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao analisar imagem';
      setError(message);
      toast.error(message);
      log.error('Analysis failed:', err);
      return false;
    } finally {
      setIsAnalyzing(false);
    }
  }, [capturedImage, capturedMimeType]);

  const clearCapture = useCallback(() => {
    setCapturedImage(null);
    setExtractedData(null);
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setIsCapturing(false);
    setIsAnalyzing(false);
    setCapturedImage(null);
    setCapturedMimeType('image/jpeg');
    setExtractedData(null);
    setError(null);
  }, []);

  return {
    isCapturing,
    isAnalyzing,
    capturedImage,
    extractedData,
    error,
    captureImage,
    analyzeImage,
    clearCapture,
    reset,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix to get just the base64
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
