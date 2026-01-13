import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WEEKDAYS } from '../constants';

interface TrainingDaysSectionProps {
  trainingDays: number[];
  onToggleDay: (day: number) => void;
}

export function TrainingDaysSection({
  trainingDays,
  onToggleDay,
}: TrainingDaysSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Calendar className="w-5 h-5 text-secondary" />
          Dias de Treino
        </CardTitle>
        <CardDescription>
          Selecione os dias da semana em que você treina (alertas de carbo são mais críticos nesses dias)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <button
              key={day.value}
              onClick={() => onToggleDay(day.value)}
              className={cn(
                'w-12 h-12 rounded-lg font-medium transition-all',
                trainingDays.includes(day.value)
                  ? 'gradient-primary text-white'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {day.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
