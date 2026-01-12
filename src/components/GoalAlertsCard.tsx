import { useGoalAlerts } from '@/hooks/useGoalAlerts';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Target, Trophy, TrendingDown, Flame, Clock, BarChart3 } from 'lucide-react';
import { ConfettiCelebration } from '@/components/ConfettiCelebration';

const ICON_MAP = {
  '🎯': Target,
  '🏆': Trophy,
  '💪': TrendingDown,
  '🔥': Flame,
  '⏰': Clock,
  '📊': BarChart3,
};

export function GoalAlertsCard() {
  const { alerts, hasGoalAlerts } = useGoalAlerts();

  // Verificar se há alguma meta alcançada para disparar confetti
  const hasReachedGoal = alerts.some(
    alert => alert.type === 'weight_reached' || alert.type === 'body_fat_reached'
  );

  if (!hasGoalAlerts) return null;

  return (
    <>
      {/* Dispara confetti quando meta é alcançada */}
      <ConfettiCelebration trigger={hasReachedGoal} type="epic" storageKey="goal_reached" />
      
      <div className="space-y-3">
      {alerts.map((alert) => {
        const IconComponent = ICON_MAP[alert.icon] || Target;
        const isReached = alert.type === 'weight_reached' || alert.type === 'body_fat_reached';
        const isDeadlineWarning = alert.type === 'deadline_warning';
        return (
          <Card 
            key={alert.id} 
            className={cn(
              "overflow-hidden border-2",
              isReached 
                ? "border-success/50 bg-success/5" 
                : isDeadlineWarning
                ? "border-warning/50 bg-warning/5"
                : "border-primary/30 bg-primary/5"
            )}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className={cn(
                  "p-2 rounded-full",
                  isReached ? "bg-success/20" : isDeadlineWarning ? "bg-warning/20" : "bg-primary/20"
                )}>
                  <IconComponent className={cn(
                    "w-5 h-5",
                    isReached ? "text-success" : isDeadlineWarning ? "text-warning" : "text-primary"
                  )} />
                </div>
                
                <div className="flex-1 space-y-2">
                  <p className="font-medium">{alert.title}</p>
                  <p className="text-sm text-muted-foreground">{alert.message}</p>
                  
                  {!isReached && !isDeadlineWarning && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progresso</span>
                        <span>{alert.progress.toFixed(0)}%</span>
                      </div>
                      <Progress value={alert.progress} className="h-2" />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      </div>
    </>
  );
}
