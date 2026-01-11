import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWeeklyCheckin, PaceStatus } from '@/hooks/useWeeklyCheckin';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  History, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  AlertCircle,
  ArrowRight
} from 'lucide-react';

const paceStatusConfig: Record<PaceStatus, {
  label: string;
  color: string;
  icon: React.ElementType;
}> = {
  ahead: {
    label: 'Acima',
    color: 'text-success',
    icon: TrendingUp,
  },
  on_track: {
    label: 'No ritmo',
    color: 'text-primary',
    icon: Target,
  },
  behind: {
    label: 'Atrás',
    color: 'text-warning',
    icon: TrendingDown,
  },
  significantly_behind: {
    label: 'Muito atrás',
    color: 'text-destructive',
    icon: AlertCircle,
  },
};

export function CheckinHistoryCard() {
  const { checkinHistory } = useWeeklyCheckin();

  if (!checkinHistory || checkinHistory.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-muted-foreground" />
          <CardTitle>Histórico de Check-ins</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {checkinHistory.map((checkin) => {
            const statusConfig = checkin.pace_status 
              ? paceStatusConfig[checkin.pace_status as PaceStatus]
              : null;
            const StatusIcon = statusConfig?.icon || Target;
            
            return (
              <div 
                key={checkin.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "p-1.5 rounded-full bg-muted",
                    statusConfig?.color
                  )}>
                    <StatusIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">
                      {format(new Date(checkin.week_start), 'dd MMM', { locale: ptBR })} - {format(new Date(checkin.week_end), 'dd MMM', { locale: ptBR })}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Esperado: {checkin.expected_weight.toFixed(1)}kg</span>
                      <span>•</span>
                      <span>Real: {checkin.actual_weight?.toFixed(1) ?? '--'}kg</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {checkin.adjustment_applied && checkin.deficit_before && checkin.deficit_after && (
                    <Badge variant="outline" className="text-xs">
                      {(checkin.deficit_before * 100).toFixed(0)}%
                      <ArrowRight className="w-3 h-3 mx-1" />
                      {(checkin.deficit_after * 100).toFixed(0)}%
                    </Badge>
                  )}
                  {statusConfig && (
                    <Badge 
                      variant="secondary" 
                      className={cn("text-xs", statusConfig.color)}
                    >
                      {statusConfig.label}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
