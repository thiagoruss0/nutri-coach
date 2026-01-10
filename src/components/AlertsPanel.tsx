import { Alert } from '@/hooks/useAlerts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Bell, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AlertsPanelProps {
  alerts: Alert[];
  isTrainingDay: boolean;
}

export function AlertsPanel({ alerts, isTrainingDay }: AlertsPanelProps) {
  if (alerts.length === 0) {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="font-medium text-success">Tudo certo!</p>
              <p className="text-sm text-muted-foreground">
                Seus macros estão dentro das metas
                {isTrainingDay && ' — Bom treino! 💪'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <Bell className="w-4 h-4 text-warning" />
          Alertas do Dia
          {isTrainingDay && (
            <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-primary/10 text-primary">
              Dia de Treino
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={cn(
              'p-3 rounded-lg border flex items-start gap-3',
              alert.level === 'danger' 
                ? 'bg-destructive/10 border-destructive/30' 
                : 'bg-warning/10 border-warning/30'
            )}
          >
            <AlertTriangle className={cn(
              'w-5 h-5 flex-shrink-0 mt-0.5',
              alert.level === 'danger' ? 'text-destructive' : 'text-warning'
            )} />
            <div className="flex-1 min-w-0">
              <p className={cn(
                'font-medium text-sm',
                alert.level === 'danger' ? 'text-destructive' : 'text-warning'
              )}>
                {alert.title}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {alert.message}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Consumido: <span className="font-medium">{alert.value.toFixed(0)}%</span> 
                {' '}(mínimo: {alert.threshold.toFixed(0)}%)
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
