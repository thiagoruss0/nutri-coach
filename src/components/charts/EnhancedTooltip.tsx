import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EnhancedTooltipProps {
  active?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload?: any[];
  label?: string;
  data?: Record<string, unknown>[];
  showComparison?: boolean;
  valueFormatter?: (value: number, dataKey: string) => string;
  previousLabel?: string;
}

export function EnhancedTooltip({
  active,
  payload,
  label,
  data = [],
  showComparison = true,
  valueFormatter = (v) => v?.toFixed(1) ?? '-',
  previousLabel = 'vs anterior',
}: EnhancedTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const currentIndex = data.findIndex((d) => d.date === label || d.dateLabel === label);
  const previousData = currentIndex > 0 ? data[currentIndex - 1] : null;

  return (
    <div className="bg-card border border-border rounded-lg shadow-lg p-3 min-w-[180px]">
      <p className="font-medium text-sm border-b border-border pb-2 mb-2">{label}</p>
      <div className="space-y-2">
        {payload
          .filter((p) => p.value != null && p.dataKey != null)
          .map((p) => {
            const dataKeyStr = String(p.dataKey);
            const value = Number(p.value);
            const prevValue = previousData?.[dataKeyStr] as number | undefined;
            const diff = prevValue != null ? value - prevValue : null;
            const diffPct = (prevValue !== null && prevValue !== undefined && prevValue !== 0 && diff !== null && diff !== undefined) 
              ? ((diff / prevValue) * 100) 
              : null;

            return (
              <div key={dataKeyStr} className="space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: p.color || 'hsl(var(--primary))' }}
                    />
                    <span className="text-sm text-muted-foreground">{p.name || dataKeyStr}</span>
                  </div>
                  <span className="font-mono font-medium text-sm">
                    {valueFormatter(value, dataKeyStr)}
                  </span>
                </div>

                {showComparison && diff !== null && (
                  <div className="flex items-center justify-end gap-1 text-xs">
                    {diff > 0 ? (
                      <TrendingUp className="w-3 h-3 text-success" />
                    ) : diff < 0 ? (
                      <TrendingDown className="w-3 h-3 text-destructive" />
                    ) : (
                      <Minus className="w-3 h-3 text-muted-foreground" />
                    )}
                    <span
                      className={cn(
                        diff > 0 && 'text-success',
                        diff < 0 && 'text-destructive',
                        diff === 0 && 'text-muted-foreground'
                      )}
                    >
                      {diff > 0 ? '+' : ''}
                      {diff.toFixed(1)}
                      {diffPct !== null && ` (${diffPct > 0 ? '+' : ''}${diffPct.toFixed(1)}%)`}
                    </span>
                    <span className="text-muted-foreground ml-1">{previousLabel}</span>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
