import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FileText } from 'lucide-react';
import { useMonthlyReports } from '@/hooks/useMonthlyReports';
import { MonthlyReportCard } from './MonthlyReportCard';
import { MonthlyReportGenerator } from './MonthlyReportGenerator';

export function MonthlyReportsSection() {
  const { reports, isLoading } = useMonthlyReports();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Generator Card */}
      <MonthlyReportGenerator />

      {/* Reports List */}
      {reports.length > 0 ? (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Relatórios Anteriores
          </h3>
          {reports.map((report, index) => (
            <MonthlyReportCard 
              key={report.id} 
              report={report}
              expanded={index === 0}
            />
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <CardTitle className="text-lg mb-2">Nenhum relatório gerado</CardTitle>
            <CardDescription>
              Gere seu primeiro relatório mensal para ver um resumo completo do seu progresso
            </CardDescription>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
