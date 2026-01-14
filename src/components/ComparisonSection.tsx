import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConsumedMeals } from '@/hooks/useConsumedMeals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, AlertTriangle, X, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComparisonSectionProps {
  date: string;
  consumedMealsData: ReturnType<typeof useConsumedMeals>;
}

export function ComparisonSection({ date, consumedMealsData }: ComparisonSectionProps) {
  const { dailyTargets, loading: configLoading } = useUserConfiguration();
  const { totalConsumed, loading: mealsLoading } = consumedMealsData;

  const isLoading = configLoading || mealsLoading;

  if (isLoading || !dailyTargets) return null;

  const getStatus = (consumed: number, planned: number) => {
    if (planned === 0) return { status: 'neutral', icon: null, label: '-', color: 'text-muted-foreground', bg: 'bg-muted/10' };
    
    const ratio = consumed / planned;
    const percentage = Math.round(ratio * 100);
    
    // Dentro da faixa ideal (90-110%)
    if (ratio >= 0.9 && ratio <= 1.1) {
      return { 
        status: 'ok', 
        icon: Check, 
        label: `OK (${percentage}%)`, 
        color: 'text-success', 
        bg: 'bg-success/10' 
      };
    }
    
    // Abaixo do planejado
    if (ratio < 1) {
      const isWarning = ratio >= 0.7; // 70-90% é warning, abaixo é danger
      return { 
        status: 'low', 
        icon: AlertTriangle, 
        label: `Abaixo (${percentage}%)`, 
        color: isWarning ? 'text-warning' : 'text-destructive', 
        bg: isWarning ? 'bg-warning/10' : 'bg-destructive/10' 
      };
    }
    
    // Acima do planejado
    const isWarning = ratio <= 1.3; // 110-130% é warning, acima é danger
    return { 
      status: 'high', 
      icon: AlertTriangle, 
      label: `Acima (${percentage}%)`, 
      color: isWarning ? 'text-warning' : 'text-destructive', 
      bg: isWarning ? 'bg-warning/10' : 'bg-destructive/10' 
    };
  };

  const proteinStatus = getStatus(totalConsumed.protein, dailyTargets.protein);
  const carbsStatus = getStatus(totalConsumed.carbs, dailyTargets.carbs);
  const fatStatus = getStatus(totalConsumed.fat, dailyTargets.fat);

  const carbRatio = dailyTargets.carbs > 0 ? totalConsumed.carbs / dailyTargets.carbs : 0;
  const lowCarbAlert = carbRatio < 0.9;

  const colorClasses = {
    protein: { bg: 'bg-protein/20', fill: 'bg-protein' },
    carbs: { bg: 'bg-carbs/20', fill: 'bg-carbs' },
    fat: { bg: 'bg-fat/20', fill: 'bg-fat' },
  };

  const macros = [
    { name: 'Proteína', colorKey: 'protein' as const, consumed: totalConsumed.protein, planned: dailyTargets.protein, ...proteinStatus, colorClass: 'text-protein' },
    { name: 'Carboidratos', colorKey: 'carbs' as const, consumed: totalConsumed.carbs, planned: dailyTargets.carbs, ...carbsStatus, colorClass: 'text-carbs' },
    { name: 'Gorduras', colorKey: 'fat' as const, consumed: totalConsumed.fat, planned: dailyTargets.fat, ...fatStatus, colorClass: 'text-fat' },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <BarChart3 className="w-5 h-5 text-secondary" />
          Comparativo do Dia
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Macro</th>
                <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Planejado</th>
                <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Consumido</th>
                <th className="py-3 px-2 text-sm font-medium text-muted-foreground min-w-[100px]">Progresso</th>
                <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Diferença</th>
                <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {macros.map((macro) => {
                const diff = macro.consumed - macro.planned;
                const percentage = macro.planned > 0 ? Math.round((macro.consumed / macro.planned) * 100) : 0;
                return (
                  <tr key={macro.name} className="border-b last:border-0">
                    <td className={cn('py-3 px-2 font-medium', macro.colorClass)}>{macro.name}</td>
                    <td className="text-right py-3 px-2 text-muted-foreground">{macro.planned.toFixed(0)}g</td>
                    <td className="text-right py-3 px-2 font-semibold">{macro.consumed.toFixed(0)}g</td>
                    <td className="py-3 px-2">
                      <div className="w-full">
                        <div className={cn('h-2.5 rounded-full overflow-hidden', colorClasses[macro.colorKey].bg)}>
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-500',
                              percentage > 110 ? 'bg-destructive' : colorClasses[macro.colorKey].fill
                            )}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className={cn('text-right py-3 px-2 font-medium', diff >= 0 ? 'text-success' : 'text-destructive')}>
                      {diff >= 0 ? '+' : ''}{diff.toFixed(0)}g
                    </td>
                    <td className="text-center py-3 px-2">
                      <span className={cn('inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium', macro.bg, macro.color)}>
                        {macro.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {lowCarbAlert && (
          <div className="mt-4 p-4 rounded-lg bg-warning/10 border border-warning/30 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-warning">Carboidratos abaixo de 90%</p>
              <p className="text-sm text-muted-foreground mt-1">
                Você consumiu {(carbRatio * 100).toFixed(0)}% dos carboidratos planejados. 
                Considere ajustar sua alimentação para atingir a meta.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
