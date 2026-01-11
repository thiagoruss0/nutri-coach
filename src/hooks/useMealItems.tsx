import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Food } from './useFoods';

export interface MealFoodItem {
  id: string;
  consumed_meal_id: string;
  food_id: string | null;
  food_name: string;
  quantity: number;
  serving_size: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  calories: number;
  created_at: string;
}

export interface MealItemTotals {
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export function useMealItems(consumedMealId: string | null) {
  const { user } = useAuth();
  const [items, setItems] = useState<MealFoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchItems = useCallback(async () => {
    // Cancel any previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    if (!consumedMealId || !user) {
      setItems([]);
      return;
    }

    // Create new AbortController for this request
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('meal_food_items')
        .select('*')
        .eq('consumed_meal_id', consumedMealId)
        .order('created_at', { ascending: true })
        .abortSignal(abortController.signal);

      if (fetchError) throw fetchError;
      
      // Only update state if request wasn't cancelled
      if (!abortController.signal.aborted) {
        setItems((data || []) as MealFoodItem[]);
      }
    } catch (err: any) {
      // Ignore abort errors
      if (err.name !== 'AbortError' && !abortController.signal.aborted) {
        setError(err.message);
      }
    } finally {
      if (!abortController.signal.aborted) {
        setLoading(false);
      }
    }
  }, [consumedMealId, user]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const addItem = useCallback(async (
    food: Food,
    grams: number = 100
  ): Promise<MealFoodItem | null> => {
    if (!consumedMealId) return null;

    // Calculate multiplier based on grams vs serving size
    const multiplier = grams / food.serving_size;
    
    const calculatedMacros = {
      protein_grams: Math.round(food.protein_grams * multiplier * 10) / 10,
      carbs_grams: Math.round(food.carbs_grams * multiplier * 10) / 10,
      fat_grams: Math.round(food.fat_grams * multiplier * 10) / 10,
      calories: Math.round(food.calories * multiplier),
    };

    try {
      const { data, error } = await supabase
        .from('meal_food_items')
        .insert({
          consumed_meal_id: consumedMealId,
          food_id: food.id,
          food_name: food.name,
          quantity: multiplier, // Store multiplier for compatibility
          serving_size: grams, // Store actual grams consumed
          ...calculatedMacros,
        })
        .select()
        .single();

      if (error) throw error;

      const newItem = data as MealFoodItem;
      setItems(prev => [...prev, newItem]);
      return newItem;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, [consumedMealId]);

  const updateItemQuantity = useCallback(async (
    itemId: string,
    quantity: number,
    originalFood: Food
  ): Promise<boolean> => {
    const calculatedMacros = {
      protein_grams: Math.round(originalFood.protein_grams * quantity * 10) / 10,
      carbs_grams: Math.round(originalFood.carbs_grams * quantity * 10) / 10,
      fat_grams: Math.round(originalFood.fat_grams * quantity * 10) / 10,
      calories: Math.round(originalFood.calories * quantity),
    };

    try {
      const { error } = await supabase
        .from('meal_food_items')
        .update({
          quantity,
          ...calculatedMacros,
        })
        .eq('id', itemId);

      if (error) throw error;

      setItems(prev => prev.map(item => 
        item.id === itemId 
          ? { ...item, quantity, ...calculatedMacros }
          : item
      ));
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const removeItem = useCallback(async (itemId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('meal_food_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      setItems(prev => prev.filter(item => item.id !== itemId));
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const totals: MealItemTotals = items.reduce(
    (acc, item) => ({
      protein: acc.protein + Number(item.protein_grams),
      carbs: acc.carbs + Number(item.carbs_grams),
      fat: acc.fat + Number(item.fat_grams),
      calories: acc.calories + Number(item.calories),
    }),
    { protein: 0, carbs: 0, fat: 0, calories: 0 }
  );

  return {
    items,
    loading,
    error,
    addItem,
    updateItemQuantity,
    removeItem,
    totals,
    refetch: fetchItems,
  };
}
