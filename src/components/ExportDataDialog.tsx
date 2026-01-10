import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useExportData, ExportFormat, ExportType } from '@/hooks/useExportData';
import { Download, FileJson, FileSpreadsheet } from 'lucide-react';

interface ExportDataDialogProps {
  trigger?: React.ReactNode;
}

export function ExportDataDialog({ trigger }: ExportDataDialogProps) {
  const [open, setOpen] = useState(false);
  const [exportType, setExportType] = useState<ExportType>('all');
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [exporting, setExporting] = useState(false);
  const { exportData } = useExportData();

  const handleExport = async () => {
    setExporting(true);
    await exportData(exportType, format);
    setExporting(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Exportar Dados
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Exportar Dados</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Data Type Selection */}
          <div className="space-y-3">
            <Label>O que exportar?</Label>
            <RadioGroup value={exportType} onValueChange={(v) => setExportType(v as ExportType)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="export-all" />
                <Label htmlFor="export-all" className="font-normal cursor-pointer">
                  Todos os dados
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="meals" id="export-meals" />
                <Label htmlFor="export-meals" className="font-normal cursor-pointer">
                  Apenas refeições/consumo
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="evolution" id="export-evolution" />
                <Label htmlFor="export-evolution" className="font-normal cursor-pointer">
                  Apenas evolução corporal
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Format Selection */}
          <div className="space-y-3">
            <Label>Formato</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={format === 'csv' ? 'default' : 'outline'}
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => setFormat('csv')}
              >
                <FileSpreadsheet className="w-6 h-6" />
                <div className="text-center">
                  <p className="font-medium">CSV</p>
                  <p className="text-xs opacity-70">Excel, planilhas</p>
                </div>
              </Button>
              <Button
                type="button"
                variant={format === 'json' ? 'default' : 'outline'}
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => setFormat('json')}
              >
                <FileJson className="w-6 h-6" />
                <div className="text-center">
                  <p className="font-medium">JSON</p>
                  <p className="text-xs opacity-70">Desenvolvedores</p>
                </div>
              </Button>
            </div>
          </div>

          {/* Export Button */}
          <Button 
            onClick={handleExport} 
            className="w-full gradient-primary"
            disabled={exporting}
          >
            <Download className="w-4 h-4 mr-2" />
            {exporting ? 'Exportando...' : 'Baixar Arquivo'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
