import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatItem {
  label: string;
  value: number;
  unit?: string;
  highlight?: boolean;
}

interface ChartStatsOverlayProps {
  stats: StatItem[];
  change?: {
    value: number;
    percentage?: number;
    isPositiveGood?: boolean;
  };
  className?: string;
}

export function ChartStatsOverlay({ stats, change, className }: ChartStatsOverlayProps) {
  const isPositive = change && change.value > 0;
  const isNegative = change && change.value < 0;
  const isGood = change?.isPositiveGood !== undefined 
    ? (isPositive && change.isPositiveGood) || (isNegative && !change.isPositiveGood)
    : null;

  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {stats.map((stat, idx) => (
        <div
          key={idx}
          className={cn(
            "px-3 py-2 rounded-lg bg-muted/50 text-center min-w-[80px]",
            stat.highlight && "bg-primary/10 border border-primary/20"
          )}
        >
          <p className="text-xs text-muted-foreground mb-0.5">{stat.label}</p>
          <p className="font-display text-lg leading-tight">
            {stat.value.toFixed(1)}
            {stat.unit && <span className="text-xs text-muted-foreground ml-0.5">{stat.unit}</span>}
          </p>
        </div>
      ))}

      {change && (
        <div
          className={cn(
            "px-3 py-2 rounded-lg text-center min-w-[100px] flex flex-col justify-center",
            isGood === true && "bg-success/10 border border-success/20",
            isGood === false && "bg-destructive/10 border border-destructive/20",
            isGood === null && "bg-muted/50"
          )}
        >
          <p className="text-xs text-muted-foreground mb-0.5">Variação</p>
          <div
            className={cn(
              "flex items-center justify-center gap-1 font-display text-lg leading-tight",
              isGood === true && "text-success",
              isGood === false && "text-destructive"
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-4 h-4" />
            ) : isNegative ? (
              <TrendingDown className="w-4 h-4" />
            ) : (
              <Minus className="w-4 h-4" />
            )}
            <span>
              {isPositive ? '+' : ''}
              {change.value.toFixed(1)}
            </span>
          </div>
          {change.percentage !== undefined && (
            <p className="text-xs text-muted-foreground">
              {change.percentage > 0 ? '+' : ''}
              {change.percentage.toFixed(1)}%
            </p>
          )}
        </div>
      )}
    </div>
  );
}
