import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { FileText, Loader2, Sparkles, Calendar } from 'lucide-react';
import { useMonthlyReports } from '@/hooks/useMonthlyReports';
import { useState } from 'react';

export function MonthlyReportGenerator() {
  const { 
    pendingMonth, 
    availableMonths, 
    generateReport, 
    isGenerating 
  } = useMonthlyReports();
  
  const [selectedMonth, setSelectedMonth] = useState<string>(
    pendingMonth?.month || availableMonths[0]?.month || ''
  );

  const handleGenerate = () => {
    if (selectedMonth) {
      generateReport(selectedMonth);
    }
  };

  return (
    <Card className="border-dashed">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="flex items-center gap-2">
              Gerar Relatório Mensal
              <Sparkles className="h-4 w-4 text-yellow-500" />
            </CardTitle>
            <CardDescription>
              Análise completa com insights de IA
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingMonth && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <Calendar className="h-4 w-4 text-yellow-600" />
            <span className="text-sm">
              Relatório de <strong className="capitalize">{pendingMonth.label}</strong> disponível para geração
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Selecione o mês" />
            </SelectTrigger>
            <SelectContent>
              {availableMonths.map((month) => (
                <SelectItem 
                  key={month.month} 
                  value={month.month}
                  disabled={month.hasReport}
                >
                  <div className="flex items-center gap-2">
                    <span className="capitalize">{month.label}</span>
                    {month.hasReport && (
                      <Badge variant="secondary" className="text-xs">
                        Gerado
                      </Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating || !selectedMonth}
            className="shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Gerar Relatório
              </>
            )}
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          O relatório incluirá: evolução de peso, check-ins semanais, nutrição média, 
          ajustes aplicados e análise personalizada por IA.
        </p>
      </CardContent>
    </Card>
  );
}
