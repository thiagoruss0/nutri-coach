import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface UseAdminReturn {
  isAdmin: boolean;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useAdmin(): UseAdminReturn {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const checkAdminRole = async () => {
    if (!user?.id) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Use the has_role function to check admin status (SECURITY DEFINER)
      const { data, error: rpcError } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin'
      });

      if (rpcError) {
        throw new Error(rpcError.message);
      }

      setIsAdmin(data === true);
    } catch (err) {
      console.error('Error checking admin role:', err);
      setError(err instanceof Error ? err : new Error('Failed to check admin status'));
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAdminRole();
  }, [user?.id]);

  return {
    isAdmin,
    isLoading,
    error,
    refetch: checkAdminRole
  };
}
