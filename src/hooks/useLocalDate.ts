import { useMemo } from 'react';
import { parseISO, format, isValid, isToday, isTomorrow, isYesterday } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface UseLocalDateOptions {
  /** Formato padrão para exibição */
  defaultFormat?: string;
}

interface UseLocalDateReturn {
  /** Objeto Date parseado corretamente no fuso local */
  date: Date;
  /** Data é válida */
  isValid: boolean;
  /** É hoje */
  isToday: boolean;
  /** É amanhã */
  isTomorrow: boolean;
  /** É ontem */
  isYesterday: boolean;
  /** Data formatada no padrão brasileiro */
  formatted: string;
  /** Data formatada curta (dd/MM/yyyy) */
  short: string;
  /** Data formatada longa (EEEE, d 'de' MMMM) */
  long: string;
  /** Data formatada com ano (EEEE, d 'de' MMMM 'de' yyyy) */
  full: string;
  /** Dia da semana */
  weekday: string;
  /** Dia e mês (d 'de' MMMM) */
  dayMonth: string;
  /** Mês e ano (MMMM 'de' yyyy) */
  monthYear: string;
  /** String ISO (yyyy-MM-dd) */
  iso: string;
  /** Formatar com padrão customizado */
  formatCustom: (pattern: string) => string;
}

/**
 * Hook para manipulação segura de datas ISO evitando problemas de fuso horário.
 * 
 * O problema: `new Date('2025-01-19')` interpreta como UTC meia-noite,
 * que no Brasil (UTC-3) vira 21:00 do dia anterior.
 * 
 * A solução: usar `parseISO` do date-fns que interpreta como data local.
 * 
 * @example
 * ```tsx
 * const { long, isToday, formatted } = useLocalDate('2025-01-19');
 * // long = "domingo, 19 de janeiro"
 * // formatted = "19/01/2025"
 * ```
 */
export function useLocalDate(
  dateInput: string | Date | null | undefined,
  options: UseLocalDateOptions = {}
): UseLocalDateReturn {
  const { defaultFormat = 'dd/MM/yyyy' } = options;

  return useMemo(() => {
    // Parse da data de forma segura
    let parsedDate: Date;
    
    if (!dateInput) {
      parsedDate = new Date(); // Fallback para data atual
    } else if (dateInput instanceof Date) {
      parsedDate = dateInput;
    } else if (typeof dateInput === 'string') {
      // Usar parseISO para strings ISO (yyyy-MM-dd) - evita problema de timezone
      parsedDate = parseISO(dateInput);
    } else {
      parsedDate = new Date();
    }

    const dateIsValid = isValid(parsedDate);
    
    // Função helper para formatação segura
    const safeFormat = (pattern: string): string => {
      if (!dateIsValid) return 'Data inválida';
      try {
        return format(parsedDate, pattern, { locale: ptBR });
      } catch {
        return 'Erro ao formatar';
      }
    };

    return {
      date: parsedDate,
      isValid: dateIsValid,
      isToday: dateIsValid && isToday(parsedDate),
      isTomorrow: dateIsValid && isTomorrow(parsedDate),
      isYesterday: dateIsValid && isYesterday(parsedDate),
      formatted: safeFormat(defaultFormat),
      short: safeFormat('dd/MM/yyyy'),
      long: safeFormat("EEEE, d 'de' MMMM"),
      full: safeFormat("EEEE, d 'de' MMMM 'de' yyyy"),
      weekday: safeFormat('EEEE'),
      dayMonth: safeFormat("d 'de' MMMM"),
      monthYear: safeFormat("MMMM 'de' yyyy"),
      iso: dateIsValid ? format(parsedDate, 'yyyy-MM-dd') : '',
      formatCustom: safeFormat,
    };
  }, [dateInput, defaultFormat]);
}

/**
 * Função utilitária para parsing seguro de data ISO (para uso fora de componentes)
 */
export function parseLocalDate(dateString: string): Date {
  return parseISO(dateString);
}

/**
 * Função utilitária para formatar data ISO de forma segura
 */
export function formatLocalDate(
  dateInput: string | Date,
  pattern: string = 'dd/MM/yyyy'
): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
  if (!isValid(date)) return 'Data inválida';
  return format(date, pattern, { locale: ptBR });
}
