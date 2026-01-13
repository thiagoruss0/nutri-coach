import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface BioimpedanceMetricCardProps {
  title: string;
  value: number | null;
  unit: string;
  icon: React.ElementType;
  trend?: number | null;
  colorClass?: string;
}

export function BioimpedanceMetricCard({ 
  title, 
  value, 
  unit, 
  icon: Icon, 
  trend, 
  colorClass = 'from-primary to-primary/80' 
}: BioimpedanceMetricCardProps) {
  if (value === null) return null;
  
  const TrendIcon = trend && trend > 0 ? TrendingUp : trend && trend < 0 ? TrendingDown : null;
  
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold">{value}</span>
              <span className="text-sm text-muted-foreground">{unit}</span>
            </div>
            {trend !== null && trend !== undefined && TrendIcon && (
              <div className={`flex items-center gap-1 text-xs ${trend > 0 ? 'text-success' : 'text-destructive'}`}>
                <TrendIcon className="w-3 h-3" />
                <span>{trend > 0 ? '+' : ''}{trend.toFixed(1)}</span>
              </div>
            )}
          </div>
          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorClass} flex items-center justify-center`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
