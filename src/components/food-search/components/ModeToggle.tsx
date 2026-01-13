import { cn } from '@/lib/utils';

interface ModeToggleProps {
  inputMode: 'grams' | 'units';
  unitLabel: string;
  onModeChange: (mode: 'grams' | 'units') => void;
}

export function ModeToggle({ inputMode, unitLabel, onModeChange }: ModeToggleProps) {
  const capitalizedLabel = unitLabel.charAt(0).toUpperCase() + unitLabel.slice(1);

  return (
    <div className="flex rounded-lg border p-1 bg-muted">
      <button
        className={cn(
          "flex-1 px-3 py-1.5 text-sm rounded-md transition-colors",
          inputMode === 'units' 
            ? "bg-background shadow-sm font-medium" 
            : "text-muted-foreground hover:text-foreground"
        )}
        onClick={() => onModeChange('units')}
      >
        {capitalizedLabel}(s)
      </button>
      <button
        className={cn(
          "flex-1 px-3 py-1.5 text-sm rounded-md transition-colors",
          inputMode === 'grams' 
            ? "bg-background shadow-sm font-medium" 
            : "text-muted-foreground hover:text-foreground"
        )}
        onClick={() => onModeChange('grams')}
      >
        Gramas
      </button>
    </div>
  );
}
