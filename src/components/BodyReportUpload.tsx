import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, FileImage, Loader2, CheckCircle, AlertCircle, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

interface BodyReportUploadProps {
  onDataExtracted: (data: ExtractedData, filePath: string) => void;
  onCancel: () => void;
}

export function BodyReportUpload({ onDataExtracted, onCancel }: BodyReportUploadProps) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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

    // Create preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file || !user) return;

    setStatus('uploading');
    setErrorMessage(null);

    try {
      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('body-reports')
        .upload(fileName, file);

      if (uploadError) {
        throw new Error('Erro ao fazer upload do arquivo');
      }

      setStatus('analyzing');

      // Convert file to base64 for AI analysis
      const base64 = await fileToBase64(file);

      // Call edge function to analyze
      const { data, error } = await supabase.functions.invoke('analyze-body-report', {
        body: {
          imageBase64: base64,
          mimeType: file.type,
        },
      });

      if (error) {
        throw new Error(error.message || 'Erro ao analisar o relatório');
      }

      if (!data.success) {
        throw new Error(data.error || 'Falha na análise');
      }

      setStatus('success');
      toast.success('Relatório analisado com sucesso!');

      // Pass extracted data to parent
      onDataExtracted(data.data, fileName);
    } catch (error) {
      console.error('Error:', error);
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
        return <Loader2 className="w-8 h-8 text-primary animate-spin" />;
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
        return 'Analisando com IA...';
      case 'success':
        return 'Análise concluída!';
      case 'error':
        return errorMessage || 'Erro na análise';
      default:
        return file ? file.name : 'Nenhum arquivo selecionado';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Upload de Relatório</h3>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <Card 
        className="border-2 border-dashed cursor-pointer hover:border-primary/50 transition-colors"
        onClick={() => fileInputRef.current?.click()}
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
          
          <p className="text-sm text-muted-foreground mb-2">
            {getStatusText()}
          </p>
          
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
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancelar
        </Button>
        <Button
          onClick={handleAnalyze}
          disabled={!file || status === 'uploading' || status === 'analyzing'}
          className="flex-1 gradient-primary"
        >
          {status === 'uploading' || status === 'analyzing' ? (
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
