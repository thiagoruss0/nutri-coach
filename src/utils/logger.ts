/**
 * Centralized logging utility for NutriCoach
 * 
 * - debug/log/warn: Only logs in development
 * - error: Always logs (for production debugging)
 * 
 * Usage:
 *   import { createLogger } from '@/utils/logger';
 *   const log = createLogger('ModuleName');
 *   log.log('message');
 *   log.error('error message', error);
 */

const isDev = import.meta.env.DEV;
const APP_PREFIX = '[NutriCoach]';

function formatMessage(module: string, args: unknown[]): unknown[] {
  return [`${APP_PREFIX}[${module}]`, ...args];
}

export const logger = {
  /**
   * Debug logs - only in development, for verbose debugging
   */
  debug: (module: string, ...args: unknown[]) => {
    if (isDev) {
      console.log(...formatMessage(module, args));
    }
  },

  /**
   * Info logs - only in development
   */
  log: (module: string, ...args: unknown[]) => {
    if (isDev) {
      console.log(...formatMessage(module, args));
    }
  },

  /**
   * Warning logs - only in development
   */
  warn: (module: string, ...args: unknown[]) => {
    if (isDev) {
      console.warn(...formatMessage(module, args));
    }
  },

  /**
   * Error logs - always logged
   * In production, could also send to monitoring service (Sentry, etc.)
   */
  error: (module: string, ...args: unknown[]) => {
    console.error(...formatMessage(module, args));
    
    // Future: Send to monitoring service in production
    // if (!isDev && typeof Sentry !== 'undefined') {
    //   Sentry.captureException(args[0]);
    // }
  },
};

/**
 * Create a scoped logger for a specific module
 * 
 * Usage:
 *   const log = createLogger('SyncQueue');
 *   log.log('Processing...'); // [NutriCoach][SyncQueue] Processing...
 */
export function createLogger(module: string) {
  return {
    debug: (...args: unknown[]) => logger.debug(module, ...args),
    log: (...args: unknown[]) => logger.log(module, ...args),
    warn: (...args: unknown[]) => logger.warn(module, ...args),
    error: (...args: unknown[]) => logger.error(module, ...args),
  };
}
