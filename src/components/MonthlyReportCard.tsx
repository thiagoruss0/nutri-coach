import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { 
  TrendingDown, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Info,
  Scale,
  Calendar,
  Utensils,
  Target,
  Download,
  ChevronDown,
  ChevronUp,
  Loader2
} from 'lucide-react';
import { MonthlyReport, AIHighlight } from '@/hooks/useMonthlyReports';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatLocalDate } from '@/hooks/useLocalDate';
import { useState, useRef } from 'react';
import { usePDFExport } from '@/hooks/usePDFExport';
import { MonthlyReportPDF } from './MonthlyReportPDF';
import { createLogger } from '@/utils/logger';

const log = createLogger('MonthlyReportCard');

interface MonthlyReportCardProps {
  report: MonthlyReport;
  expanded?: boolean;
}

export function MonthlyReportCard({ report, expanded: initialExpanded = false }: MonthlyReportCardProps) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const [showPrintVersion, setShowPrintVersion] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const { exportToPDF, isExporting } = usePDFExport();
  
  const reportDate = new Date(report.report_month);
  const monthLabel = format(reportDate, "MMMM 'de' yyyy", { locale: ptBR });

  const getHighlightIcon = (type: AIHighlight['type']) => {
    switch (type) {
      case 'positive':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getHighlightBg = (type: AIHighlight['type']) => {
    switch (type) {
      case 'positive':
        return 'bg-green-500/10 border-green-500/20';
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500/20';
      default:
        return 'bg-blue-500/10 border-blue-500/20';
    }
  };

  const handleExportPDF = async () => {
    setShowPrintVersion(true);
    
    // Wait for render
    await new Promise(resolve => setTimeout(resolve, 100));
    
    if (reportRef.current) {
      const monthSlug = format(reportDate, 'MMMM-yyyy', { locale: ptBR }).toLowerCase().replace(/\s/g, '-');
      
      try {
        await exportToPDF(reportRef.current, {
          filename: `relatorio-${monthSlug}.pdf`,
          orientation: 'portrait'
        });
      } catch (error) {
        log.error('Error exporting PDF:', error);
      }
    }
    
    setShowPrintVersion(false);
  };

  const weightChangeColor = report.weight_change
    ? report.weight_change < 0
      ? 'text-green-500'
      : 'text-red-500'
    : 'text-muted-foreground';

  const WeightIcon = report.weight_change && report.weight_change < 0 ? TrendingDown : TrendingUp;

  return (
    <>
    <Card className="w-full print:shadow-none print:border-0">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="capitalize">{monthLabel}</CardTitle>
              <CardDescription>
                Gerado em {formatLocalDate(report.generated_at, "dd/MM/yyyy 'às' HH:mm")}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleExportPDF} 
              disabled={isExporting}
              className="print:hidden"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-1" />
              )}
              PDF
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setExpanded(!expanded)}
              className="print:hidden"
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* AI Summary */}
        {report.ai_summary && (
          <div className="p-4 rounded-lg bg-muted/50 border">
            <p className="text-sm leading-relaxed">{report.ai_summary}</p>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Weight Change */}
          <div className="p-3 rounded-lg bg-muted/30 border">
            <div className="flex items-center gap-2 mb-1">
              <Scale className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Peso</span>
            </div>
            <div className={`text-lg font-bold ${weightChangeColor}`}>
              {report.weight_change !== null ? (
                <span className="flex items-center gap-1">
                  <WeightIcon className="h-4 w-4" />
                  {report.weight_change > 0 ? '+' : ''}{report.weight_change.toFixed(1)} kg
                </span>
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </div>
          </div>

          {/* Check-ins */}
          <div className="p-3 rounded-lg bg-muted/30 border">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Check-ins</span>
            </div>
            <div className="text-lg font-bold">
              {report.checkins_on_track}/{report.total_checkins}
              <span className="text-xs font-normal text-muted-foreground ml-1">no ritmo</span>
            </div>
          </div>

          {/* Days Logged */}
          <div className="p-3 rounded-lg bg-muted/30 border">
            <div className="flex items-center gap-2 mb-1">
              <Utensils className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Dias Registrados</span>
            </div>
            <div className="text-lg font-bold">
              {report.days_logged}
              <span className="text-xs font-normal text-muted-foreground ml-1">dias</span>
            </div>
          </div>

          {/* Adjustments */}
          <div className="p-3 rounded-lg bg-muted/30 border">
            <div className="flex items-center gap-2 mb-1">
              <Target className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Ajustes</span>
            </div>
            <div className="text-lg font-bold">
              {report.total_adjustments}
              <span className="text-xs font-normal text-muted-foreground ml-1">no déficit</span>
            </div>
          </div>
        </div>

        {/* Expanded Content */}
        {(expanded || initialExpanded) && (
          <>
            <Separator />

            {/* Weight Details */}
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Scale className="h-4 w-4" />
                Evolução de Peso
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Inicial</span>
                  <span className="font-medium">{report.start_weight?.toFixed(1) || '-'} kg</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Final</span>
                  <span className="font-medium">{report.end_weight?.toFixed(1) || '-'} kg</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Menor</span>
                  <span className="font-medium">{report.lowest_weight?.toFixed(1) || '-'} kg</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Maior</span>
                  <span className="font-medium">{report.highest_weight?.toFixed(1) || '-'} kg</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Média</span>
                  <span className="font-medium">{report.avg_weight?.toFixed(1) || '-'} kg</span>
                </div>
              </div>

              {/* Body Fat if available */}
              {report.start_body_fat && (
                <div className="grid grid-cols-3 gap-3 text-sm mt-2">
                  <div className="p-2 rounded bg-muted/30">
                    <span className="text-muted-foreground block">% Gordura Inicial</span>
                    <span className="font-medium">{report.start_body_fat.toFixed(1)}%</span>
                  </div>
                  <div className="p-2 rounded bg-muted/30">
                    <span className="text-muted-foreground block">% Gordura Final</span>
                    <span className="font-medium">{report.end_body_fat?.toFixed(1) || '-'}%</span>
                  </div>
                  <div className="p-2 rounded bg-muted/30">
                    <span className="text-muted-foreground block">Variação</span>
                    <span className={`font-medium ${report.body_fat_change && report.body_fat_change < 0 ? 'text-green-500' : ''}`}>
                      {report.body_fat_change ? `${report.body_fat_change > 0 ? '+' : ''}${report.body_fat_change.toFixed(1)}%` : '-'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Check-in Details */}
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Check-ins Semanais
              </h4>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                  {report.checkins_on_track} no ritmo
                </Badge>
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                  {report.checkins_behind} atrás
                </Badge>
                <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30">
                  {report.checkins_ahead} à frente
                </Badge>
              </div>

              {/* Deficit Adjustments */}
              {report.deficit_adjustments.length > 0 && (
                <div className="mt-2">
                  <span className="text-sm text-muted-foreground">Ajustes aplicados:</span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {report.deficit_adjustments.map((adj, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {format(new Date(adj.date), 'dd/MM')}: {adj.from.toFixed(0)}% → {adj.to.toFixed(0)}%
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Nutrition */}
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <Utensils className="h-4 w-4" />
                Nutrição (Médias Diárias)
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Calorias</span>
                  <span className="font-medium">{report.avg_daily_calories?.toFixed(0) || '-'} kcal</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Proteína</span>
                  <span className="font-medium">{report.avg_daily_protein?.toFixed(0) || '-'}g</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Carboidratos</span>
                  <span className="font-medium">{report.avg_daily_carbs?.toFixed(0) || '-'}g</span>
                </div>
                <div className="p-2 rounded bg-muted/30">
                  <span className="text-muted-foreground block">Gordura</span>
                  <span className="font-medium">{report.avg_daily_fat?.toFixed(0) || '-'}g</span>
                </div>
              </div>
            </div>

            {/* AI Highlights */}
            {report.ai_highlights.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="font-semibold">Destaques</h4>
                  <div className="space-y-2">
                    {report.ai_highlights.map((highlight, index) => (
                      <div
                        key={index}
                        className={`flex items-start gap-2 p-3 rounded-lg border ${getHighlightBg(highlight.type)}`}
                      >
                        {getHighlightIcon(highlight.type)}
                        <span className="text-sm">{highlight.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* AI Recommendations */}
            {report.ai_recommendations.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Recomendações para o Próximo Mês
                  </h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm">
                    {report.ai_recommendations.map((rec, index) => (
                      <li key={index} className="text-muted-foreground">
                        <span className="text-foreground">{rec}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </>
            )}

            {/* Goal Progress */}
            {report.goal_progress_percentage !== null && (
              <>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">Progresso da Meta</span>
                    <span className="text-muted-foreground">{report.goal_progress_percentage.toFixed(1)}%</span>
                  </div>
                  <Progress value={report.goal_progress_percentage} className="h-2" />
                </div>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>

    {/* PDF Version - rendered off-screen */}
    {showPrintVersion && (
      <div 
        style={{ position: 'absolute', left: '-9999px', top: 0 }}
        aria-hidden="true"
      >
        <MonthlyReportPDF ref={reportRef} report={report} />
      </div>
    )}
  </>
  );
}
