import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

export interface SubscriptionStatus {
  has_access: boolean;
  access_type: 'trial' | 'subscription' | 'lifetime' | 'expired' | 'suspended' | 'no_profile';
  days_remaining: number;
  subscription_tier: 'monthly' | 'annual' | null;
  subscription_end?: string;
  trial_ends_at?: string;
}

interface UseSubscriptionReturn {
  subscription: SubscriptionStatus | null;
  isLoading: boolean;
  error: Error | null;
  checkSubscription: () => Promise<void>;
  createCheckout: (plan: 'monthly' | 'annual') => Promise<string | null>;
  openCustomerPortal: () => Promise<string | null>;
}

export function useSubscription(): UseSubscriptionReturn {
  const { user, session } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const checkSubscription = useCallback(async () => {
    if (!user || !session?.access_token) {
      setSubscription(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fnError } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      setSubscription(data as SubscriptionStatus);
    } catch (err) {
      console.error('Error checking subscription:', err);
      setError(err instanceof Error ? err : new Error('Failed to check subscription'));
      
      // Fallback: assumir que tem acesso se houver erro (evita bloquear usuário)
      setSubscription({
        has_access: true,
        access_type: 'trial',
        days_remaining: 7,
        subscription_tier: null,
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, session?.access_token]);

  const createCheckout = useCallback(async (plan: 'monthly' | 'annual'): Promise<string | null> => {
    if (!session?.access_token) {
      throw new Error('User not authenticated');
    }

    try {
      const { data, error: fnError } = await supabase.functions.invoke('create-checkout', {
        body: { plan },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      return data?.url || null;
    } catch (err) {
      console.error('Error creating checkout:', err);
      throw err;
    }
  }, [session?.access_token]);

  const openCustomerPortal = useCallback(async (): Promise<string | null> => {
    if (!session?.access_token) {
      throw new Error('User not authenticated');
    }

    try {
      const { data, error: fnError } = await supabase.functions.invoke('customer-portal', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      return data?.url || null;
    } catch (err) {
      console.error('Error opening customer portal:', err);
      throw err;
    }
  }, [session?.access_token]);

  // Check subscription on mount and when user changes
  useEffect(() => {
    if (user) {
      checkSubscription();
    } else {
      setSubscription(null);
      setIsLoading(false);
    }
  }, [user, checkSubscription]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      checkSubscription();
    }, 60000);

    return () => clearInterval(interval);
  }, [user, checkSubscription]);

  // Check for checkout success/cancel in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get('checkout');
    
    if (checkoutStatus === 'success') {
      // Refresh subscription status after successful checkout
      setTimeout(() => {
        checkSubscription();
      }, 2000);
      
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (checkoutStatus === 'canceled') {
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [checkSubscription]);

  return {
    subscription,
    isLoading,
    error,
    checkSubscription,
    createCheckout,
    openCustomerPortal,
  };
}
