import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addDays, subDays, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface DateSelectorProps {
  date: Date;
  onChange: (date: Date) => void;
}

export function DateSelector({ date, onChange }: DateSelectorProps) {
  const goToPreviousDay = () => onChange(subDays(date, 1));
  const goToNextDay = () => onChange(addDays(date, 1));
  const goToToday = () => onChange(new Date());

  const isTodaySelected = isToday(date);

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" onClick={goToPreviousDay}>
        <ChevronLeft className="w-4 h-4" />
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="min-w-[180px] justify-start gap-2">
            <CalendarDays className="w-4 h-4" />
            {format(date, "d 'de' MMM, yyyy", { locale: ptBR })}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="center">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => d && onChange(d)}
            locale={ptBR}
          />
        </PopoverContent>
      </Popover>

      <Button variant="outline" size="icon" onClick={goToNextDay}>
        <ChevronRight className="w-4 h-4" />
      </Button>

      {!isTodaySelected && (
        <Button variant="ghost" size="sm" onClick={goToToday}>
          Hoje
        </Button>
      )}
    </div>
  );
}
