import { useState, useCallback, useRef, useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { supabase } from '@/integrations/supabase/client';
import { createLogger } from '@/utils/logger';

const log = createLogger('BarcodeScanner');

export interface BarcodeProduct {
  barcode: string;
  name: string;
  brand?: string;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams?: number;
  sodium_mg?: number;
  image_url?: string;
  source: 'local' | 'openfoodfacts';
}

interface UseBarcodeScanner {
  isScanning: boolean;
  isSearching: boolean;
  detectedCode: string | null;
  foundProduct: BarcodeProduct | null;
  error: string | null;
  scannerRef: React.RefObject<HTMLDivElement>;
  startScanner: () => Promise<void>;
  stopScanner: () => void;
  searchByCode: (code: string) => Promise<void>;
  reset: () => void;
}

export function useBarcodeScanner(): UseBarcodeScanner {
  const [isScanning, setIsScanning] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [foundProduct, setFoundProduct] = useState<BarcodeProduct | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isStartingRef = useRef(false);

  const stopScanner = useCallback(async () => {
    if (html5QrCodeRef.current) {
      try {
        const state = html5QrCodeRef.current.getState();
        if (state === 2) { // SCANNING state
          await html5QrCodeRef.current.stop();
        }
        html5QrCodeRef.current.clear();
      } catch (err) {
        log.error('Error stopping scanner:', err);
      }
      html5QrCodeRef.current = null;
    }
    setIsScanning(false);
    isStartingRef.current = false;
  }, []);

  const searchByCode = useCallback(async (code: string) => {
    const cleanCode = code.replace(/\D/g, '');
    
    if (![8, 12, 13, 14].includes(cleanCode.length)) {
      setError('Código de barras inválido. Use EAN-8, EAN-13 ou UPC.');
      return;
    }

    setIsSearching(true);
    setDetectedCode(cleanCode);
    setError(null);
    setFoundProduct(null);

    try {
      log.log(`Searching for barcode: ${cleanCode}`);
      
      const { data, error: fnError } = await supabase.functions.invoke('lookup-barcode', {
        body: { barcode: cleanCode },
      });

      if (fnError) {
        throw fnError;
      }

      if (data?.success && data?.product) {
        log.log(`Found product: ${data.product.name}`);
        setFoundProduct(data.product);
      } else {
        log.log('Product not found');
        setError('Produto não encontrado. Tente escanear a tabela nutricional ou criar manualmente.');
      }
    } catch (err) {
      log.error('Error searching barcode:', err);
      setError('Erro ao buscar produto. Tente novamente.');
    } finally {
      setIsSearching(false);
    }
  }, []);

  const startScanner = useCallback(async () => {
    if (isStartingRef.current || !scannerRef.current) return;
    isStartingRef.current = true;
    
    setError(null);
    setFoundProduct(null);
    setDetectedCode(null);

    try {
      // Create unique ID for scanner element
      const scannerId = 'barcode-scanner-' + Date.now();
      scannerRef.current.id = scannerId;

      html5QrCodeRef.current = new Html5Qrcode(scannerId);

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 100 },
        aspectRatio: 1.5,
        formatsToSupport: [
          0, // QR_CODE (fallback)
          1, // AZTEC
          2, // CODABAR
          3, // CODE_39
          4, // CODE_93
          5, // CODE_128
          6, // DATA_MATRIX
          7, // MAXICODE
          8, // ITF
          9, // EAN_13
          10, // EAN_8
          11, // PDF_417
          12, // RSS_14
          13, // RSS_EXPANDED
          14, // UPC_A
          15, // UPC_E
          16, // UPC_EAN_EXTENSION
        ],
      };

      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        config,
        async (decodedText) => {
          log.log(`Barcode detected: ${decodedText}`);
          
          // Vibrate on detection (if supported)
          if (navigator.vibrate) {
            navigator.vibrate(100);
          }
          
          // Stop scanner and search
          await stopScanner();
          await searchByCode(decodedText);
        },
        () => {
          // Ignore QR scan errors (no code detected)
        }
      );

      setIsScanning(true);
      log.log('Scanner started successfully');
    } catch (err: unknown) {
      log.error('Error starting scanner:', err);
      isStartingRef.current = false;
      
      const errorMessage = err instanceof Error ? err.message : String(err);
      
      if (errorMessage.includes('Permission') || errorMessage.includes('NotAllowed')) {
        setError('Permissão da câmera negada. Permita o acesso à câmera nas configurações do navegador.');
      } else if (errorMessage.includes('NotFound') || errorMessage.includes('DevicesNotFound')) {
        setError('Câmera não encontrada. Use o campo abaixo para digitar o código manualmente.');
      } else {
        setError('Erro ao iniciar câmera. Use o campo abaixo para digitar o código.');
      }
    }
  }, [stopScanner, searchByCode]);

  const reset = useCallback(() => {
    stopScanner();
    setDetectedCode(null);
    setFoundProduct(null);
    setError(null);
    setIsSearching(false);
  }, [stopScanner]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  return {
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
  };
}
