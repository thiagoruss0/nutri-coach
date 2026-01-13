import { 
  startOfMonth, 
  endOfMonth, 
  subMonths, 
  format, 
  getDate,
  differenceInDays,
  addDays,
  subDays,
  isToday,
  parseISO
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Wrapper para format com locale ptBR por padrão
export const formatPtBR = (
  date: Date | string, 
  pattern: string
): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, pattern, { locale: ptBR });
};

// Formatos comuns pré-definidos
export const formatDate = (date: Date | string) => 
  formatPtBR(date, 'dd/MM/yyyy');

export const formatDateShort = (date: Date | string) => 
  formatPtBR(date, 'dd/MM');

export const formatMonthYear = (date: Date | string) => 
  formatPtBR(date, "MMMM 'de' yyyy");

export const formatMonthOnly = (date: Date | string) => 
  formatPtBR(date, 'MMMM');

export const formatDayMonth = (date: Date | string) => 
  formatPtBR(date, "d 'de' MMMM");

export const formatISODate = (date: Date) => 
  format(date, 'yyyy-MM-dd');

export const formatISOMonth = (date: Date) => 
  format(date, 'yyyy-MM');

// Utilitários para mês anterior (caso comum)
export interface MonthRange {
  start: Date;
  end: Date;
  formatted: string;
  isoDate: string;
  isoMonth: string;
}

export const getLastMonthRange = (): MonthRange => {
  const lastMonth = startOfMonth(subMonths(new Date(), 1));
  return {
    start: lastMonth,
    end: endOfMonth(lastMonth),
    formatted: formatMonthYear(lastMonth),
    isoDate: formatISODate(lastMonth),
    isoMonth: formatISOMonth(lastMonth),
  };
};

export const getMonthRange = (monthsAgo: number): MonthRange => {
  const targetMonth = startOfMonth(subMonths(new Date(), monthsAgo));
  return {
    start: targetMonth,
    end: endOfMonth(targetMonth),
    formatted: formatMonthYear(targetMonth),
    isoDate: formatISODate(targetMonth),
    isoMonth: formatISOMonth(targetMonth),
  };
};

// Verificação de período do mês
export const isWithinFirstDaysOfMonth = (days: number = 5): boolean => {
  return getDate(new Date()) <= days;
};

// Re-exportar funções date-fns mais usadas
export { 
  differenceInDays, 
  addDays, 
  subDays, 
  isToday, 
  parseISO,
  startOfMonth,
  endOfMonth,
  subMonths,
  getDate,
  format
};
