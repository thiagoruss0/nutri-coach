import { cn } from '@/lib/utils';
import { Check, AlertTriangle, X, Trophy } from 'lucide-react';
import { AlertLevel } from '@/hooks/useAlerts';

interface StatusIndicatorProps {
  level: AlertLevel;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
}

const LEVEL_CONFIG: Record<AlertLevel, { 
  icon: typeof Check; 
  label: string; 
  bgClass: string; 
  textClass: string;
  borderClass: string;
}> = {
  ok: {
    icon: Check,
    label: 'OK',
    bgClass: 'bg-success/10',
    textClass: 'text-success',
    borderClass: 'border-success/30',
  },
  warning: {
    icon: AlertTriangle,
    label: 'Atenção',
    bgClass: 'bg-warning/10',
    textClass: 'text-warning',
    borderClass: 'border-warning/30',
  },
  danger: {
    icon: X,
    label: 'Fora',
    bgClass: 'bg-destructive/10',
    textClass: 'text-destructive',
    borderClass: 'border-destructive/30',
  },
  success: {
    icon: Trophy,
    label: 'Sucesso',
    bgClass: 'bg-success/10',
    textClass: 'text-success',
    borderClass: 'border-success/30',
  },
};

const SIZE_CONFIG = {
  sm: { wrapper: 'px-2 py-0.5', icon: 'w-3 h-3', text: 'text-xs' },
  md: { wrapper: 'px-2.5 py-1', icon: 'w-4 h-4', text: 'text-sm' },
  lg: { wrapper: 'px-3 py-1.5', icon: 'w-5 h-5', text: 'text-base' },
};

export function StatusIndicator({ level, size = 'md', showLabel = true, label }: StatusIndicatorProps) {
  const config = LEVEL_CONFIG[level];
  const sizeConfig = SIZE_CONFIG[size];
  const Icon = config.icon;

  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full font-medium border',
      config.bgClass,
      config.textClass,
      config.borderClass,
      sizeConfig.wrapper,
      sizeConfig.text
    )}>
      <Icon className={sizeConfig.icon} />
      {showLabel && <span>{label || config.label}</span>}
    </span>
  );
}

// Traffic light component
interface TrafficLightProps {
  level: AlertLevel;
  size?: 'sm' | 'md' | 'lg';
}

const LIGHT_SIZE = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

export function TrafficLight({ level, size = 'md' }: TrafficLightProps) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-full bg-muted/50">
      <div className={cn(
        LIGHT_SIZE[size],
        'rounded-full transition-colors',
        level === 'danger' ? 'bg-destructive' : 'bg-muted'
      )} />
      <div className={cn(
        LIGHT_SIZE[size],
        'rounded-full transition-colors',
        level === 'warning' ? 'bg-warning' : 'bg-muted'
      )} />
      <div className={cn(
        LIGHT_SIZE[size],
        'rounded-full transition-colors',
        (level === 'ok' || level === 'success') ? 'bg-success' : 'bg-muted'
      )} />
    </div>
  );
}
