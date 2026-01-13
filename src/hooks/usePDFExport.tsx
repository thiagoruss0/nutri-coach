import { useState } from 'react';
import html2pdf from 'html2pdf.js';
import { toast } from '@/hooks/use-toast';
import { createLogger } from '@/utils/logger';

const log = createLogger('PDFExport');

interface PDFExportOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: string;
  margin?: number;
  scale?: number;
}

export function usePDFExport() {
  const [isExporting, setIsExporting] = useState(false);

  const exportToPDF = async (
    element: HTMLElement,
    options: PDFExportOptions = {}
  ) => {
    setIsExporting(true);

    const defaultOptions = {
      margin: 10,
      filename: 'relatorio.pdf',
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 3,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: options.orientation || ('portrait' as const)
      },
      pagebreak: { 
        mode: ['avoid-all', 'css', 'legacy'] 
      }
    };

    try {
      await html2pdf()
        .from(element)
        .set({
          ...defaultOptions,
          filename: options.filename || defaultOptions.filename,
          margin: options.margin ?? defaultOptions.margin,
        })
        .save();

      toast({
        title: "PDF exportado!",
        description: "O relatório foi baixado com sucesso.",
      });
    } catch (error) {
      log.error('Error exporting PDF:', error);
      toast({
        title: "Erro na exportação",
        description: "Não foi possível gerar o PDF. Tente novamente.",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportToPDF, isExporting };
}
