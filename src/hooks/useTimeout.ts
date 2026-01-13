import { useEffect, useRef, useCallback } from 'react';

/**
 * Hook para executar callback após delay
 * Cleanup automático no unmount ou quando delay muda para null
 * 
 * @param callback - Função a ser executada
 * @param delay - Delay em ms, ou null para desativar
 * 
 * @example
 * // Esconder mensagem após 2 segundos quando showSuccess é true
 * useTimeout(() => setShowSuccess(false), showSuccess ? 2000 : null);
 */
export function useTimeout(callback: () => void, delay: number | null): void {
  const savedCallback = useRef(callback);

  // Atualizar ref do callback sem resetar o timer
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    // Não executar se delay for null
    if (delay === null) return;

    const timer = setTimeout(() => {
      savedCallback.current();
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);
}

/**
 * Hook que retorna funções para controlar timeout manualmente
 * Útil quando você precisa disparar o timeout em resposta a eventos
 * 
 * @example
 * const { trigger, cancel, isActive } = useTimeoutFn(() => setVisible(false), 2000);
 * // Chamar trigger() quando quiser iniciar o timeout
 * // Chamar cancel() para cancelar
 */
export function useTimeoutFn(
  callback: () => void, 
  delay: number
): {
  trigger: () => void;
  cancel: () => void;
  isActive: boolean;
} {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedCallback = useRef(callback);
  const isActiveRef = useRef(false);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      isActiveRef.current = false;
    }
  }, []);

  const trigger = useCallback(() => {
    cancel();
    isActiveRef.current = true;
    timeoutRef.current = setTimeout(() => {
      isActiveRef.current = false;
      timeoutRef.current = null;
      savedCallback.current();
    }, delay);
  }, [delay, cancel]);

  // Cleanup on unmount
  useEffect(() => cancel, [cancel]);

  return { trigger, cancel, isActive: isActiveRef.current };
}
