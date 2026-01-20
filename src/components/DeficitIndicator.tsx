import { Card, CardContent } from '@/components/ui/card';
import { Flame, Zap, TrendingDown, TrendingUp, Minus, Scale } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calculateWeeklyWeightChange } from '@/utils/nutrition';

interface DeficitIndicatorProps {
  tdee: number;
  targetCalories: number;
  consumedCalories: number;
  phase: 'CUT' | 'MANTER' | 'GANHO';
}

export function DeficitIndicator({ 
  tdee, 
  targetCalories, 
  consumedCalories, 
  phase 
}: DeficitIndicatorProps) {
  const deficit = tdee - targetCalories;
  const deficitPercentage = (deficit / tdee) * 100;
  const isDeficit = deficit > 0;
  const isSurplus = deficit < 0;
  
  // Calculate expected weekly weight change
  const expectedWeeklyChange = calculateWeeklyWeightChange(deficit);
  
  // Determine zone based on deficit percentage
  const getZone = () => {
    const absPercentage = Math.abs(deficitPercentage);
    if (absPercentage > 30) return { label: 'Muito Agressivo', color: 'text-destructive', bgColor: 'bg-destructive/10' };
    if (absPercentage >= 15 && absPercentage <= 25) return { label: 'Zona Ideal', color: 'text-success', bgColor: 'bg-success/10' };
    if (absPercentage < 15 && absPercentage > 5) return { label: 'Moderado', color: 'text-warning', bgColor: 'bg-warning/10' };
    return { label: 'Manutenção', color: 'text-muted-foreground', bgColor: 'bg-muted' };
  };

  const zone = getZone();
  
  // Progress based on consumption
  const consumptionProgress = (consumedCalories / targetCalories) * 100;
  
  const phaseInfo = {
    CUT: { icon: TrendingDown, label: 'Déficit', color: 'text-primary' },
    MANTER: { icon: Minus, label: 'Manutenção', color: 'text-secondary' },
    GANHO: { icon: TrendingUp, label: 'Superávit', color: 'text-accent' },
  };

  const PhaseIcon = phaseInfo[phase].icon;

  return (
    <Card className="overflow-hidden">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl gradient-energy flex items-center justify-center glow-accent">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-display text-xl">Balanço Energético</h3>
            <p className="text-sm text-muted-foreground">Baseado no seu TDEE individual</p>
          </div>
        </div>

        {/* TDEE and Target */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Flame className="w-4 h-4" />
              TDEE Estimado
            </div>
            <p className="font-display text-2xl">{tdee.toFixed(0)} <span className="text-base font-normal text-muted-foreground">kcal</span></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <PhaseIcon className={cn("w-4 h-4", phaseInfo[phase].color)} />
              Meta Diária
            </div>
            <p className="font-display text-2xl">{targetCalories.toFixed(0)} <span className="text-base font-normal text-muted-foreground">kcal</span></p>
          </div>
        </div>

        {/* Deficit/Surplus Display */}
        <div className={cn("p-4 rounded-lg mb-4", zone.bgColor)}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">
              {isDeficit ? 'Déficit' : isSurplus ? 'Superávit' : 'Equilíbrio'}
            </span>
            <span className={cn("text-xs px-2 py-0.5 rounded-full", zone.bgColor, zone.color)}>
              {zone.label}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={cn("font-display text-3xl", zone.color)}>
              {isDeficit ? '-' : isSurplus ? '+' : ''}{Math.abs(deficit).toFixed(0)}
            </span>
            <span className="text-muted-foreground">kcal</span>
            <span className={cn("text-sm ml-2", zone.color)}>
              ({isDeficit ? '-' : isSurplus ? '+' : ''}{Math.abs(deficitPercentage).toFixed(0)}%)
            </span>
          </div>
        </div>

        {/* Deficit Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>0%</span>
            <span>Meta</span>
            <span>TDEE</span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden relative">
            {/* Target marker */}
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-primary z-10"
              style={{ left: `${(targetCalories / tdee) * 100}%` }}
            />
            {/* Consumed progress */}
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                consumptionProgress > 100 ? 'bg-destructive' : 'gradient-primary'
              )}
              style={{ width: `${Math.min((consumedCalories / tdee) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Consumido: {consumedCalories.toFixed(0)} kcal</span>
            <span>{consumptionProgress.toFixed(0)}% da meta</span>
          </div>
        </div>

        {/* Expected Weight Change */}
        <div className="flex items-center gap-3 p-3 rounded-lg border bg-card">
          <Scale className="w-5 h-5 text-muted-foreground" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Taxa esperada</p>
            <p className="font-display text-lg">
              {expectedWeeklyChange > 0 ? '-' : expectedWeeklyChange < 0 ? '+' : ''}
              {Math.abs(expectedWeeklyChange).toFixed(2)} kg/semana
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">
              {isDeficit ? 'perda' : isSurplus ? 'ganho' : 'manutenção'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
