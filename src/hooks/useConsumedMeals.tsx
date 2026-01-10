import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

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

export function useConsumedMeals(date: string) {
  const { user } = useAuth();
  const [meals, setMeals] = useState<ConsumedMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setMeals([]);
      setLoading(false);
      return;
    }

    fetchMeals();
  }, [user, date]);

  const fetchMeals = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('consumed_meals')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date);

      if (error) throw error;
      setMeals((data || []) as ConsumedMeal[]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const upsertMeal = async (mealType: MealType, macros: { protein: number; carbs: number; fat: number; notes?: string }) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('consumed_meals')
        .upsert({
          user_id: user.id,
          date,
          meal_type: mealType,
          protein_grams: macros.protein,
          carbs_grams: macros.carbs,
          fat_grams: macros.fat,
          notes: macros.notes,
        }, { onConflict: 'user_id,date,meal_type' })
        .select()
        .single();

      if (error) throw error;

      setMeals(prev => {
        const existing = prev.findIndex(m => m.meal_type === mealType);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = data as ConsumedMeal;
          return updated;
        }
        return [...prev, data as ConsumedMeal];
      });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteMeal = async (mealType: MealType) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('consumed_meals')
        .delete()
        .eq('user_id', user.id)
        .eq('date', date)
        .eq('meal_type', mealType);

      if (error) throw error;

      setMeals(prev => prev.filter(m => m.meal_type !== mealType));
    } catch (err: any) {
      setError(err.message);
    }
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

  return { meals, loading, error, upsertMeal, deleteMeal, getMealByType, totalConsumed, refetch: fetchMeals };
}
