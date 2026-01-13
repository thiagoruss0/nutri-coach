import { supabase } from '@/integrations/supabase/client';
import { createLogger } from '@/utils/logger';

const log = createLogger('SyncQueue');

export interface QueuedOperation {
  id: string;
  type: 'upsert' | 'delete' | 'update';
  table: string;
  data: Record<string, unknown>;
  filter?: Record<string, unknown>;
  onConflict?: string;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface SyncQueueState {
  pendingCount: number;
  isSyncing: boolean;
  lastError: string | null;
}

const STORAGE_KEY = 'lovable_sync_queue';
const FAILED_QUEUE_KEY = 'lovable_failed_queue';
const RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000]; // Exponential backoff

type QueueListener = (state: SyncQueueState) => void;

class SyncQueue {
  private queue: QueuedOperation[] = [];
  private listeners: Set<QueueListener> = new Set();
  private isProcessing = false;
  private state: SyncQueueState = {
    pendingCount: 0,
    isSyncing: false,
    lastError: null,
  };

  constructor() {
    this.loadFromStorage();
    
    // Process queue when coming back online
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        log.log('Online - processing queue');
        this.processQueue();
      });
    }
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
        this.updateState({ pendingCount: this.queue.length });
      }
    } catch (e) {
      log.error('Error loading from storage:', e);
      this.queue = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    } catch (e) {
      log.error('Error saving to storage:', e);
    }
  }

  private updateState(updates: Partial<SyncQueueState>) {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  subscribe(listener: QueueListener): () => void {
    this.listeners.add(listener);
    // Immediately call with current state
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): SyncQueueState {
    return this.state;
  }

  getPendingCount(): number {
    return this.queue.length;
  }

  // Check if there are pending operations
  hasPending(): boolean {
    return this.queue.length > 0;
  }

  // Synchronously flush queue to storage (for beforeunload)
  flushSync(): void {
    this.saveToStorage();
  }

  enqueue(operation: Omit<QueuedOperation, 'id' | 'timestamp' | 'retryCount'>): string {
    const id = `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const queuedOp: QueuedOperation = {
      ...operation,
      id,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: operation.maxRetries ?? 5,
    };

    // Check for existing operation on same record to avoid duplicates
    const existingIndex = this.queue.findIndex(op => 
      op.table === operation.table && 
      op.type === operation.type &&
      JSON.stringify(op.filter) === JSON.stringify(operation.filter) &&
      op.onConflict === operation.onConflict
    );

    if (existingIndex >= 0) {
      // Merge data with existing operation
      this.queue[existingIndex] = {
        ...this.queue[existingIndex],
        data: { ...this.queue[existingIndex].data, ...operation.data },
        timestamp: Date.now(),
      };
    } else {
      this.queue.push(queuedOp);
    }

    this.saveToStorage();
    this.updateState({ pendingCount: this.queue.length, lastError: null });

    // Try to process immediately if online
    if (navigator.onLine) {
      this.processQueue();
    }

    return id;
  }

  async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0 || !navigator.onLine) {
      return;
    }

    this.isProcessing = true;
    this.updateState({ isSyncing: true });

    log.log(`Processing ${this.queue.length} operations`);

    // Process operations in order
    while (this.queue.length > 0 && navigator.onLine) {
      const operation = this.queue[0];
      const success = await this.executeOperation(operation);

      if (success) {
        this.queue.shift(); // Remove processed operation
        this.saveToStorage();
        this.updateState({ pendingCount: this.queue.length });
      } else {
        // If failed, increment retry count or move to failed queue
        operation.retryCount++;
        
        if (operation.retryCount >= operation.maxRetries) {
          log.error(`Max retries reached for operation ${operation.id}`);
          this.moveToFailedQueue(operation);
          this.queue.shift();
          this.saveToStorage();
          this.updateState({ 
            pendingCount: this.queue.length,
            lastError: `Falha ao sincronizar: ${operation.table}`
          });
        } else {
          // Wait and retry
          const delay = RETRY_DELAYS[Math.min(operation.retryCount, RETRY_DELAYS.length - 1)];
          log.log(`Retrying operation ${operation.id} in ${delay}ms`);
          this.saveToStorage();
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    this.isProcessing = false;
    this.updateState({ isSyncing: false });
    log.log('Processing complete');
  }

  private async executeOperation(operation: QueuedOperation): Promise<boolean> {
    try {
      log.log(`Executing ${operation.type} on ${operation.table}`);

      switch (operation.type) {
        case 'upsert': {
          // Use raw fetch to avoid TypeScript strict typing
          // IMPORTANT: on_conflict must be in the URL for Supabase REST API to do upsert
          let url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${operation.table}`;
          
          if (operation.onConflict) {
            url += `?on_conflict=${operation.onConflict}`;
          }
          
          const response = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
              'Prefer': operation.onConflict 
                ? `resolution=merge-duplicates,return=minimal` 
                : 'return=minimal',
            },
            body: JSON.stringify(operation.data),
          });
          
          if (!response.ok) {
            const error = await response.text();
            throw new Error(error);
          }
          break;
        }

        case 'update': {
          let url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${operation.table}`;
          
          if (operation.filter) {
            const params = new URLSearchParams();
            Object.entries(operation.filter).forEach(([key, value]) => {
              params.append(key, `eq.${value}`);
            });
            url += `?${params.toString()}`;
          }
          
          const response = await fetch(url, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
              'Prefer': 'return=minimal',
            },
            body: JSON.stringify(operation.data),
          });
          
          if (!response.ok) {
            const error = await response.text();
            throw new Error(error);
          }
          break;
        }

        case 'delete': {
          let url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${operation.table}`;
          
          if (operation.filter) {
            const params = new URLSearchParams();
            Object.entries(operation.filter).forEach(([key, value]) => {
              params.append(key, `eq.${value}`);
            });
            url += `?${params.toString()}`;
          }
          
          const response = await fetch(url, {
            method: 'DELETE',
            headers: {
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
            },
          });
          
          if (!response.ok) {
            const error = await response.text();
            throw new Error(error);
          }
          break;
        }
      }

      return true;
    } catch (error) {
      log.error('Error executing operation:', error);
      return false;
    }
  }

  private moveToFailedQueue(operation: QueuedOperation) {
    try {
      const failedQueue = JSON.parse(localStorage.getItem(FAILED_QUEUE_KEY) || '[]');
      failedQueue.push({
        ...operation,
        failedAt: Date.now(),
      });
      localStorage.setItem(FAILED_QUEUE_KEY, JSON.stringify(failedQueue));
    } catch (e) {
      log.error('Error saving to failed queue:', e);
    }
  }

  getFailedOperations(): QueuedOperation[] {
    try {
      return JSON.parse(localStorage.getItem(FAILED_QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  }

  clearFailedQueue() {
    localStorage.removeItem(FAILED_QUEUE_KEY);
  }

  retryFailedOperations() {
    const failed = this.getFailedOperations();
    failed.forEach(op => {
      this.enqueue({
        type: op.type,
        table: op.table,
        data: op.data,
        filter: op.filter,
        onConflict: op.onConflict,
        maxRetries: op.maxRetries,
      });
    });
    this.clearFailedQueue();
  }
}

// Singleton instance
export const syncQueue = new SyncQueue();
