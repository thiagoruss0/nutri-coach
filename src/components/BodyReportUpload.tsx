import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, FileImage, Loader2, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { validateExtractedData, type ExtractedData, type ValidationResult } from '@/utils/bodyReportValidation';
import { createLogger } from '@/utils/logger';

const log = createLogger('BodyReportUpload');

interface BodyReportUploadProps {
  onDataExtracted: (data: ExtractedData, filePath: string, validationWarnings?: string[]) => void;
  onCancel: () => void;
}

const MAX_RETRIES = 2;
const RETRY_DELAY = 1500;

export function BodyReportUpload({ onDataExtracted, onCancel }: BodyReportUploadProps) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'retrying' | 'validating' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(selectedFile.type)) {
      toast.error('Formato inválido. Use JPG, PNG, WebP ou PDF.');
      return;
    }

    // Validate file size (max 10MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Máximo 10MB.');
      return;
    }

    setFile(selectedFile);
    setStatus('idle');
    setErrorMessage(null);
    setRetryCount(0);

    // Create preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }
  };

  const analyzeWithRetry = async (base64: string, mimeType: string): Promise<{ data: ExtractedData; validation: ValidationResult }> => {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        if (attempt > 0) {
          setStatus('retrying');
          setRetryCount(attempt);
          await new Promise(r => setTimeout(r, RETRY_DELAY));
        }

        setStatus('analyzing');

        const { data, error } = await supabase.functions.invoke('analyze-body-report', {
          body: {
            imageBase64: base64,
            mimeType: mimeType,
          },
        });

        if (error) {
          throw new Error(error.message || 'Erro ao analisar o relatório');
        }

        if (!data.success) {
          throw new Error(data.error || 'Falha na análise');
        }

        // Validate extracted data
        setStatus('validating');
        const validation = validateExtractedData(data.data);

        if (!validation.isValid && attempt < MAX_RETRIES) {
          // If validation failed and we have retries left, try again
          throw new Error('Dados extraídos fora do range esperado');
        }

        return { data: validation.correctedData, validation };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Erro desconhecido');
        log.error(`Attempt ${attempt + 1} failed:`, lastError.message);
        
        if (attempt === MAX_RETRIES) {
          throw lastError;
        }
      }
    }

    throw lastError || new Error('Falha após todas as tentativas');
  };

  const handleAnalyze = async () => {
    if (!file) return;

    setStatus('uploading');
    setErrorMessage(null);
    setRetryCount(0);

    try {
      // Verificar/renovar sessão antes do upload
      const { data: { session }, error: sessionError } = await supabase.auth.refreshSession();
      
      if (sessionError || !session?.user) {
        log.error('Session refresh failed:', sessionError);
        throw new Error('Sessão expirada. Por favor, faça login novamente.');
      }
      
      const userId = session.user.id;

      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;

      log.log('Uploading file:', { userId, fileName, fileSize: file.size, fileType: file.type });

      const { error: uploadError } = await supabase.storage
        .from('body-reports')
        .upload(fileName, file);

      if (uploadError) {
        log.error('Storage upload error:', uploadError);
        
        // Detectar erros de RLS especificamente
        if (uploadError.message?.includes('security') || 
            uploadError.message?.includes('policy') ||
            (uploadError as any).statusCode === '403') {
          throw new Error('Sessão expirada. Faça login novamente.');
        }
        
        throw new Error('Erro ao fazer upload do arquivo. Tente novamente.');
      }

      // Convert file to base64 for AI analysis
      const base64 = await fileToBase64(file);

      // Analyze with retry logic
      const { data: extractedData, validation } = await analyzeWithRetry(base64, file.type);

      setStatus('success');
      
      if (validation.warnings.length > 0) {
        toast.success('Relatório analisado! Verifique os avisos.');
      } else {
        toast.success('Relatório analisado com sucesso!');
      }

      // Pass extracted data and warnings to parent
      onDataExtracted(extractedData, fileName, validation.warnings);
    } catch (error) {
      log.error('Error processing report:', error);
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Erro desconhecido');
      toast.error(error instanceof Error ? error.message : 'Erro ao processar relatório');
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix to get just the base64
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'uploading':
      case 'analyzing':
      case 'validating':
        return <Loader2 className="w-8 h-8 text-primary animate-spin" />;
      case 'retrying':
        return <RefreshCw className="w-8 h-8 text-warning animate-spin" />;
      case 'success':
        return <CheckCircle className="w-8 h-8 text-success" />;
      case 'error':
        return <AlertCircle className="w-8 h-8 text-destructive" />;
      default:
        return <FileImage className="w-8 h-8 text-muted-foreground" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'uploading':
        return 'Enviando arquivo...';
      case 'analyzing':
        return retryCount > 0 ? `Analisando com IA... (tentativa ${retryCount + 1}/${MAX_RETRIES + 1})` : 'Analisando com IA...';
      case 'retrying':
        return `Tentando novamente... (${retryCount + 1}/${MAX_RETRIES + 1})`;
      case 'validating':
        return 'Validando dados...';
      case 'success':
        return 'Análise concluída!';
      case 'error':
        return errorMessage || 'Erro na análise';
      default:
        return file ? file.name : 'Nenhum arquivo selecionado';
    }
  };

  const isProcessing = status === 'uploading' || status === 'analyzing' || status === 'retrying' || status === 'validating';

  return (
    <div className="space-y-4">
      <Card 
        className="border-2 border-dashed cursor-pointer hover:border-primary/50 transition-colors"
        onClick={() => !isProcessing && fileInputRef.current?.click()}
      >
        <CardContent className="py-8 flex flex-col items-center justify-center text-center">
          {preview ? (
            <img 
              src={preview} 
              alt="Preview" 
              className="max-h-48 rounded-lg mb-4 object-contain"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              {getStatusIcon()}
            </div>
          )}
          
          <p className={`text-sm mb-2 ${status === 'retrying' ? 'text-warning' : 'text-muted-foreground'}`}>
            {getStatusText()}
          </p>

          {status === 'retrying' && (
            <p className="text-xs text-muted-foreground mb-2">
              A primeira tentativa não conseguiu extrair todos os dados
            </p>
          )}
          
          {!file && (
            <>
              <Upload className="w-5 h-5 text-primary mb-2" />
              <p className="text-sm font-medium">
                Clique para selecionar
              </p>
              <p className="text-xs text-muted-foreground">
                JPG, PNG, WebP ou PDF (máx. 10MB)
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={handleFileSelect}
        className="hidden"
      />

      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancel} className="flex-1" disabled={isProcessing}>
          Cancelar
        </Button>
        <Button
          onClick={handleAnalyze}
          disabled={!file || isProcessing}
          className="flex-1 gradient-primary"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processando...
            </>
          ) : (
            'Analisar com IA'
          )}
        </Button>
      </div>

      <p className="text-xs text-center text-muted-foreground">
        Suporta relatórios InBody, Fitdays e outras balanças de bioimpedância
      </p>
    </div>
  );
}
