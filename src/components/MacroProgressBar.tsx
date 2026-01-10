import { cn } from '@/lib/utils';

interface MacroProgressBarProps {
  label: string;
  current: number;
  target: number;
  color: 'protein' | 'carbs' | 'fat';
  unit?: string;
  showPercentage?: boolean;
}

const colorClasses = {
  protein: {
    bg: 'bg-protein/20',
    fill: 'bg-protein',
    text: 'text-protein',
  },
  carbs: {
    bg: 'bg-carbs/20',
    fill: 'bg-carbs',
    text: 'text-carbs',
  },
  fat: {
    bg: 'bg-fat/20',
    fill: 'bg-fat',
    text: 'text-fat',
  },
};

export function MacroProgressBar({
  label,
  current,
  target,
  color,
  unit = 'g',
  showPercentage = true,
}: MacroProgressBarProps) {
  const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0;
  const isOver = current > target;
  const colors = colorClasses[color];

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className={cn('font-medium text-sm', colors.text)}>{label}</span>
        <span className="text-sm text-muted-foreground">
          <span className={cn('font-semibold', isOver ? 'text-destructive' : colors.text)}>
            {current.toFixed(0)}
          </span>
          <span className="mx-1">/</span>
          <span>{target.toFixed(0)}{unit}</span>
          {showPercentage && (
            <span className="ml-2 text-xs">({percentage.toFixed(0)}%)</span>
          )}
        </span>
      </div>
      <div className={cn('h-3 rounded-full overflow-hidden', colors.bg)}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            isOver ? 'bg-destructive' : colors.fill
          )}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}
