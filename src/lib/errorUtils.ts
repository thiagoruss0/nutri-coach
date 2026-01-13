/**
 * Type-safe error handling utilities for catch blocks
 * Replaces `catch (err: any)` with `catch (err: unknown)` + helper functions
 */

/**
 * Extracts a string message from an unknown error type
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Erro desconhecido';
}

/**
 * Checks if an error is an AbortError (from aborted fetch requests)
 */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/**
 * Checks if an error is a network error
 */
export function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message?.toLowerCase() || '';
  return (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('net::err') ||
    message.includes('timeout') ||
    message.includes('econnrefused')
  );
}

/**
 * Checks if error is a Zod validation error and extracts the first message
 */
export function getZodErrorMessage(error: unknown): string | null {
  if (
    error &&
    typeof error === 'object' &&
    'errors' in error &&
    Array.isArray((error as { errors: unknown[] }).errors)
  ) {
    const zodError = error as { errors: { message?: string }[] };
    return zodError.errors[0]?.message || null;
  }
  return null;
}
