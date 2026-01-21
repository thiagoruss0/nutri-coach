import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { getErrorMessage, isNetworkError } from '@/lib/errorUtils';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';

const log = createLogger('Foods');

// Retry configuration for network resilience
const MAX_RETRIES = 3;
const RETRY_DELAYS = [500, 1000, 2000]; // Exponential backoff delays in ms

export interface Food {
  id: string;
  name: string;
  category: string | null;
  serving_size: number;
  serving_unit: string;
  serving_description: string | null;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams: number | null;
  sodium_mg: number | null;
  source: string;
  user_id: string | null;
}

export interface NewFood {
  name: string;
  category?: string;
  serving_size: number;
  serving_unit?: string;
  serving_description?: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams?: number;
  sodium_mg?: number;
  barcode?: string;
  source?: string;
}

// Daily values for %VD calculation (ANVISA 2000kcal reference)
export const DAILY_VALUES = {
  calories: 2000,
  protein: 75,
  carbs: 300,
  fat: 55,
  fiber: 25,
  sodium: 2400,
};

export function calcPercentVD(value: number, macro: keyof typeof DAILY_VALUES): number {
  return Math.round((value / DAILY_VALUES[macro]) * 100);
}

export function useFoods() {
  const { user } = useAuth();
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const searchFoods = useCallback(async (query: string, retryCount = 0): Promise<Food[]> => {
    if (!query || query.length < 2) {
      setFoods([]);
      setLoading(false);
      return [];
    }

    // Increment request ID to track latest request
    const currentRequestId = ++requestIdRef.current;
    
    setLoading(true);
    setError(null);

    try {
      // Build query to get public foods (user_id is null) and user's custom foods
      let queryBuilder = supabase
        .from('foods')
        .select('*')
        .ilike('name', `%${query}%`)
        .order('name')
        .limit(20);

      // Filter: public foods OR user's own foods
      if (user) {
        queryBuilder = queryBuilder.or(`user_id.is.null,user_id.eq.${user.id}`);
      } else {
        queryBuilder = queryBuilder.is('user_id', null);
      }

      const { data, error: searchError } = await queryBuilder;

      // Only update state if this is still the latest request
      if (currentRequestId !== requestIdRef.current) {
        log.log(`Ignoring stale search response for "${query}"`);
        return [];
      }

      if (searchError) {
        log.error('Search error:', searchError);
        throw searchError;
      }

      log.log(`Search for "${query}": ${data?.length || 0} results`);
      const results = (data || []) as Food[];
      setFoods(results);
      return results;
    } catch (err: unknown) {
      // Retry with exponential backoff on network errors
      if (retryCount < MAX_RETRIES && isNetworkError(err)) {
        const delay = RETRY_DELAYS[retryCount] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
        log.log(`Network error, retrying search in ${delay}ms (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
        await new Promise(r => setTimeout(r, delay));
        return searchFoods(query, retryCount + 1);
      }
      
      // Only update error state if this is still the latest request
      if (currentRequestId === requestIdRef.current) {
        log.error('Search failed after retries:', err);
        const message = getErrorMessage(err);
        setError(message);
        
        // Toast notification for immediate user feedback
        toast.error(
          isNetworkError(err) 
            ? 'Verifique sua conexão e tente novamente.' 
            : 'Erro ao buscar alimentos. Tente novamente.'
        );
      }
      return [];
    } finally {
      // Only update loading state if this is still the latest request
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [user]);

  const getFoodById = useCallback(async (id: string): Promise<Food | null> => {
    try {
      const { data, error } = await supabase
        .from('foods')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data as Food | null;
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return null;
    }
  }, []);

  const addCustomFood = useCallback(async (food: NewFood): Promise<Food | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('foods')
        .insert({
          ...food,
          user_id: user.id,
          source: food.source || 'custom',
        })
        .select()
        .single();

      if (error) throw error;
      return data as Food;
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return null;
    }
  }, [user]);

  const getFoodsByCategory = useCallback(async (category: string): Promise<Food[]> => {
    try {
      const { data, error } = await supabase
        .from('foods')
        .select('*')
        .or(`user_id.is.null${user ? `,user_id.eq.${user.id}` : ''}`)
        .eq('category', category)
        .order('name');

      if (error) throw error;
      return (data || []) as Food[];
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return [];
    }
  }, [user]);

  const getCategories = useCallback(async (): Promise<string[]> => {
    try {
      const { data, error } = await supabase
        .from('foods')
        .select('category')
        .or(`user_id.is.null${user ? `,user_id.eq.${user.id}` : ''}`)
        .not('category', 'is', null);

      if (error) throw error;

      const categories = [...new Set((data || []).map(d => d.category).filter(Boolean))];
      return categories as string[];
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return [];
    }
  }, [user]);

  return {
    foods,
    loading,
    error,
    searchFoods,
    getFoodById,
    addCustomFood,
    getFoodsByCategory,
    getCategories,
  };
}
