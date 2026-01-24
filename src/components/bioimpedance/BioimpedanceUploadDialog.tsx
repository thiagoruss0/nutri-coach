import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { BodyReportUpload } from '@/components/BodyReportUpload';
import { ExtractedDataReview } from '@/components/ExtractedDataReview';
import { Plus } from 'lucide-react';
import type { ExtractedData } from './types';

interface BioimpedanceUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uploadStep: 'upload' | 'review';
  extractedData: ExtractedData | null;
  validationWarnings: string[];
  existingRecordDate?: string | null;
  onDataExtracted: (data: ExtractedData, path: string, warnings?: string[]) => void;
  onConfirm: (data: ExtractedData) => void;
  onCancel: () => void;
  onBackToUpload: () => void;
  saving: boolean;
}

export function BioimpedanceUploadDialog({
  open,
  onOpenChange,
  uploadStep,
  extractedData,
  validationWarnings,
  existingRecordDate,
  onDataExtracted,
  onConfirm,
  onCancel,
  onBackToUpload,
  saving,
}: BioimpedanceUploadDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="gradient-primary glow-primary">
          <Plus className="w-4 h-4 mr-2" />
          Novo Exame
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {uploadStep === 'upload' ? 'Upload de Relatório' : 'Revisar Dados'}
          </DialogTitle>
        </DialogHeader>
        
        {uploadStep === 'upload' && (
          <BodyReportUpload 
            onDataExtracted={onDataExtracted}
            onCancel={onCancel}
          />
        )}
        
        {uploadStep === 'review' && extractedData && (
          <ExtractedDataReview
            data={extractedData}
            validationWarnings={validationWarnings}
            existingRecordDate={existingRecordDate}
            onConfirm={onConfirm}
            onCancel={onBackToUpload}
            saving={saving}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
