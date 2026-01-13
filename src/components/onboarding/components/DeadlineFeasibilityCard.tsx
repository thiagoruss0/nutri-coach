import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DeadlineFeasibility } from '../types';
import { Phase } from '@/hooks/useUserConfiguration';

interface DeadlineFeasibilityCardProps {
  feasibility: DeadlineFeasibility;
  goal: Phase;
}

export function DeadlineFeasibilityCard({ feasibility, goal }: DeadlineFeasibilityCardProps) {
  return (
    <div className={cn(
      "p-4 rounded-lg space-y-2 border",
      feasibility.status === 'on_track' && "bg-success/10 border-success/30",
      feasibility.status === 'tight' && "bg-warning/10 border-warning/30",
      feasibility.status === 'insufficient' && "bg-destructive/10 border-destructive/30"
    )}>
      <div className="flex items-center gap-2">
        {feasibility.status === 'on_track' && (
          <>
            <CheckCircle className="w-5 h-5 text-success" />
            <span className="font-medium text-success">Ritmo adequado!</span>
          </>
        )}
        {feasibility.status === 'tight' && (
          <>
            <AlertTriangle className="w-5 h-5 text-warning" />
            <span className="font-medium text-warning">Ritmo apertado</span>
          </>
        )}
        {feasibility.status === 'insufficient' && (
          <>
            <XCircle className="w-5 h-5 text-destructive" />
            <span className="font-medium text-destructive">Ritmo insuficiente</span>
          </>
        )}
      </div>
      
      <div className="text-sm space-y-1 text-muted-foreground">
        <div className="flex justify-between">
          <span>Tempo até prazo:</span>
          <span className="font-medium text-foreground">{feasibility.weeksUntilDeadline} semanas</span>
        </div>
        <div className="flex justify-between">
          <span>Tempo necessário:</span>
          <span className="font-medium text-foreground">~{feasibility.estimatedWeeks} semanas</span>
        </div>
      </div>
      
      {feasibility.status === 'insufficient' && (
        <p className="text-xs text-muted-foreground pt-2">
          💡 Considere estender o prazo ou aumentar o {goal === 'CUT' ? 'déficit' : 'superávit'} no passo anterior
        </p>
      )}
    </div>
  );
}
