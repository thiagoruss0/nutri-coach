import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Food } from './useFoods';
import { getErrorMessage } from '@/lib/errorUtils';
import { createLogger } from '@/utils/logger';

const log = createLogger('MealItems');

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

  // Fetch items when consumedMealId changes - reactive approach
  useEffect(() => {
    if (!consumedMealId || !user) {
      setItems([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchData = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('meal_food_items')
          .select('*')
          .eq('consumed_meal_id', consumedMealId)
          .order('created_at', { ascending: true });

        if (fetchError) throw fetchError;
        
        if (!cancelled) {
          setItems((data || []) as MealFoodItem[]);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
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
  }, [consumedMealId, user?.id]);

  // Manual refetch function for use after mutations
  const refetch = useCallback(async () => {
    if (!consumedMealId || !user) return;
    
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('meal_food_items')
        .select('*')
        .eq('consumed_meal_id', consumedMealId)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;
      setItems((data || []) as MealFoodItem[]);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [consumedMealId, user]);

  /**
   * Add a food item to the meal.
   * @param food The food to add
   * @param grams Amount in grams
   * @param mealIdOverride Optional meal ID to use instead of the hook's consumedMealId.
   *                       Useful when the meal was just created and the hook hasn't re-rendered yet.
   */
  const addItem = useCallback(async (
    food: Food,
    grams: number = 100,
    mealIdOverride?: string
  ): Promise<MealFoodItem | null> => {
    const targetMealId = mealIdOverride ?? consumedMealId;
    
    if (!targetMealId) {
      log.error('addItem called without a valid meal ID');
      return null;
    }

    // Calculate multiplier based on grams vs serving size
    if (!food.serving_size || food.serving_size === 0) {
      log.error('Invalid serving size for food:', food.id);
      return null;
    }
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
          consumed_meal_id: targetMealId,
          food_id: food.id,
          food_name: food.name,
          quantity: multiplier, // Store multiplier for compatibility
          serving_size: grams, // Store actual grams consumed
          ...calculatedMacros,
        })
        .select()
        .single();

      if (error) {
        log.error('addItem error:', error, { targetMealId, foodId: food.id });
        throw error;
      }

      const newItem = data as MealFoodItem;
      setItems(prev => [...prev, newItem]);
      return newItem;
    } catch (err: unknown) {
      setError(getErrorMessage(err));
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
    } catch (err: unknown) {
      setError(getErrorMessage(err));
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
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return false;
    }
  }, []);

  const updateItemGrams = useCallback(async (
    itemId: string,
    newGrams: number
  ): Promise<boolean> => {
    const currentItem = items.find(item => item.id === itemId);
    if (!currentItem || currentItem.serving_size === 0) return false;

    const ratio = newGrams / currentItem.serving_size;

    const calculatedMacros = {
      protein_grams: Math.round(currentItem.protein_grams * ratio * 10) / 10,
      carbs_grams: Math.round(currentItem.carbs_grams * ratio * 10) / 10,
      fat_grams: Math.round(currentItem.fat_grams * ratio * 10) / 10,
      calories: Math.round(currentItem.calories * ratio),
    };

    try {
      const { error } = await supabase
        .from('meal_food_items')
        .update({
          serving_size: newGrams,
          quantity: currentItem.quantity * ratio,
          ...calculatedMacros,
        })
        .eq('id', itemId);

      if (error) throw error;

      setItems(prev => prev.map(item => 
        item.id === itemId 
          ? { ...item, serving_size: newGrams, quantity: currentItem.quantity * ratio, ...calculatedMacros }
          : item
      ));
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      return false;
    }
  }, [items]);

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
    updateItemGrams,
    removeItem,
    totals,
    refetch,
  };
}
