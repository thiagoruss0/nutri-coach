import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { syncQueue } from '@/lib/syncQueue';
import { toast } from 'sonner';

export type MealType = 'post_workout' | 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'supper';

export interface ConsumedMeal {
  id: string;
  user_id: string;
  date: string;
  meal_type: MealType;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  notes?: string;
}

const CACHE_PREFIX = 'meals_cache_';

function getCacheKey(userId: string, date: string): string {
  return `${CACHE_PREFIX}${userId}_${date}`;
}

function loadFromCache(userId: string, date: string): ConsumedMeal[] {
  try {
    const cached = localStorage.getItem(getCacheKey(userId, date));
    return cached ? JSON.parse(cached) : [];
  } catch {
    return [];
  }
}

function saveToCache(userId: string, date: string, meals: ConsumedMeal[]) {
  try {
    localStorage.setItem(getCacheKey(userId, date), JSON.stringify(meals));
  } catch (e) {
    console.error('[useConsumedMeals] Error saving to cache:', e);
  }
}

export function useConsumedMeals(date: string) {
  const { user } = useAuth();
  const [meals, setMeals] = useState<ConsumedMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load from cache first, then fetch with race condition protection
  useEffect(() => {
    let cancelled = false;
    
    if (!user) {
      setMeals([]);
      setLoading(false);
      return;
    }

    // Load cached data immediately
    const cached = loadFromCache(user.id, date);
    if (cached.length > 0) {
      setMeals(cached);
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('consumed_meals')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', date);

        if (cancelled) return; // Ignore if cancelled
        
        if (error) throw error;
        
        const fetchedMeals = (data || []) as ConsumedMeal[];
        setMeals(fetchedMeals);
        saveToCache(user.id, date, fetchedMeals);
      } catch (err: unknown) {
        if (cancelled) return; // Ignore if cancelled
        
        const message = err instanceof Error ? err.message : 'Erro desconhecido';
        // Only set error if we don't have cached data
        if (cached.length === 0) {
          setError(message);
        }
        console.error('[useConsumedMeals] Fetch error:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();
    
    return () => { 
      cancelled = true; 
    };
  }, [user, date]);

  const fetchMeals = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('consumed_meals')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date);

      if (error) throw error;
      
      const fetchedMeals = (data || []) as ConsumedMeal[];
      setMeals(fetchedMeals);
      saveToCache(user.id, date, fetchedMeals);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error('[useConsumedMeals] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user, date]);

  /**
   * Ensures a meal record exists for the given type, creating it if necessary.
   * Returns the meal with a real database ID (not temp ID).
   * Use this before adding food items to guarantee a valid foreign key.
   */
  const ensureMeal = useCallback(async (mealType: MealType): Promise<ConsumedMeal | null> => {
    if (!user) return null;

    // Check if meal already exists with a real ID
    const existing = meals.find(m => m.meal_type === mealType);
    if (existing && !existing.id.startsWith('temp_')) {
      return existing;
    }

    // Create or get the meal from the database
    try {
      const { data, error } = await supabase
        .from('consumed_meals')
        .upsert({
          user_id: user.id,
          date,
          meal_type: mealType,
          protein_grams: existing?.protein_grams ?? 0,
          carbs_grams: existing?.carbs_grams ?? 0,
          fat_grams: existing?.fat_grams ?? 0,
        }, {
          onConflict: 'user_id,date,meal_type',
        })
        .select()
        .single();

      if (error) throw error;

      const mealWithRealId = data as ConsumedMeal;

      // Update local state with the real ID
      setMeals(prev => {
        const idx = prev.findIndex(m => m.meal_type === mealType);
        let updated: ConsumedMeal[];
        if (idx >= 0) {
          updated = [...prev];
          updated[idx] = mealWithRealId;
        } else {
          updated = [...prev, mealWithRealId];
        }
        saveToCache(user.id, date, updated);
        return updated;
      });

      return mealWithRealId;
    } catch (err) {
      console.error('[useConsumedMeals] ensureMeal error:', err);
      toast.error('Não foi possível criar a refeição. Verifique sua conexão.');
      return null;
    }
  }, [user, date, meals]);

  const upsertMeal = async (mealType: MealType, macros: { protein: number; carbs: number; fat: number; notes?: string }) => {
    if (!user) return;

    const tempId = `temp_${Date.now()}`;
    const mealData = {
      user_id: user.id,
      date,
      meal_type: mealType,
      protein_grams: macros.protein,
      carbs_grams: macros.carbs,
      fat_grams: macros.fat,
      notes: macros.notes,
    };

    // 1. Optimistic update
    setMeals(prev => {
      const existing = prev.findIndex(m => m.meal_type === mealType);
      const optimisticMeal: ConsumedMeal = { id: tempId, ...mealData };
      
      let updated: ConsumedMeal[];
      if (existing >= 0) {
        updated = [...prev];
        updated[existing] = optimisticMeal;
      } else {
        updated = [...prev, optimisticMeal];
      }
      
      // Save to cache immediately
      saveToCache(user.id, date, updated);
      return updated;
    });

    // 2. Enqueue for sync
    syncQueue.enqueue({
      type: 'upsert',
      table: 'consumed_meals',
      data: mealData,
      onConflict: 'user_id,date,meal_type',
      maxRetries: 5,
    });
  };

  const deleteMeal = async (mealType: MealType) => {
    if (!user) return;

    // 1. Optimistic update
    setMeals(prev => {
      const updated = prev.filter(m => m.meal_type !== mealType);
      saveToCache(user.id, date, updated);
      return updated;
    });

    // 2. Enqueue for sync
    syncQueue.enqueue({
      type: 'delete',
      table: 'consumed_meals',
      data: {},
      filter: {
        user_id: user.id,
        date: date,
        meal_type: mealType,
      },
      maxRetries: 5,
    });
  };

  const getMealByType = (type: MealType): ConsumedMeal | undefined => {
    return meals.find(m => m.meal_type === type);
  };

  const totalConsumed = {
    protein: meals.reduce((sum, m) => sum + Number(m.protein_grams), 0),
    carbs: meals.reduce((sum, m) => sum + Number(m.carbs_grams), 0),
    fat: meals.reduce((sum, m) => sum + Number(m.fat_grams), 0),
    calories: meals.reduce((sum, m) => 
      sum + (Number(m.protein_grams) * 4) + (Number(m.carbs_grams) * 4) + (Number(m.fat_grams) * 9), 0),
  };

  return { meals, loading, error, upsertMeal, deleteMeal, getMealByType, totalConsumed, refetch: fetchMeals, ensureMeal };
}
