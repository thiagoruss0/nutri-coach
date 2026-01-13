import { cn } from '@/lib/utils';

interface StepIndicatorProps {
  step: number;
  totalSteps: number;
}

export function StepIndicator({ step, totalSteps }: StepIndicatorProps) {
  return (
    <div className="flex justify-center gap-2 pt-2">
      {Array.from({ length: totalSteps }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'w-2 h-2 rounded-full transition-all',
            i + 1 === step ? 'bg-primary w-4' : i + 1 < step ? 'bg-primary/50' : 'bg-muted'
          )}
        />
      ))}
    </div>
  );
}
