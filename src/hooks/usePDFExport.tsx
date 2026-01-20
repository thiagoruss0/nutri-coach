import { useState } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';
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

    const {
      filename = 'relatorio.pdf',
      orientation = 'portrait',
      margin = 10,
      scale = 3,
    } = options;

    try {
      // Capture element as canvas
      const canvas = await html2canvas(element, {
        scale,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      
      // A4 dimensions in mm
      const pdfWidth = orientation === 'portrait' ? 210 : 297;
      const pdfHeight = orientation === 'portrait' ? 297 : 210;
      
      const imgWidth = pdfWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      const pdf = new jsPDF({
        orientation,
        unit: 'mm',
        format: 'a4',
      });

      let heightLeft = imgHeight;
      let position = margin;
      let page = 1;

      // Add first page
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - margin * 2);

      // Add additional pages if needed
      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= (pdfHeight - margin * 2);
        page++;
      }

      pdf.save(filename);

      toast.success("PDF exportado!", {
        description: "O relatório foi baixado com sucesso.",
      });
    } catch (error) {
      log.error('Error exporting PDF:', error);
      toast.error("Erro na exportação", {
        description: "Não foi possível gerar o PDF. Tente novamente.",
      });
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportToPDF, isExporting };
}
