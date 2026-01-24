import { useState, useEffect, useCallback } from 'react';
import { Food, useFoods } from '@/hooks/useFoods';
import { useDebounce } from '@/hooks/useDebounce';
import { ExtractedNutritionData } from './useNutritionScanner';

export interface CustomFoodData {
  name: string;
  serving_size: number;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams?: number;
  sodium_mg?: number;
}

const initialCustomFood: CustomFoodData = {
  name: '',
  serving_size: 100,
  calories: 0,
  protein_grams: 0,
  carbs_grams: 0,
  fat_grams: 0,
};

export function useFoodSearch() {
  const { foods, loading, error, searchFoods, addCustomFood } = useFoods();
  
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [customFood, setCustomFood] = useState<CustomFoodData>(initialCustomFood);
  const [isAdding, setIsAdding] = useState(false);

  // Debounced search
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      searchFoods(debouncedQuery);
    }
  }, [debouncedQuery, searchFoods]);

  const handleSelectFood = useCallback((food: Food) => {
    console.log('[FoodSearch] Selecionando alimento:', food.name, 'ID:', food.id);
    setSelectedFood(food);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedFood(null);
  }, []);

  const resetState = useCallback(() => {
    setSelectedFood(null);
    setQuery('');
    setIsCreatingCustom(false);
    setCustomFood(initialCustomFood);
  }, []);

  const startCustomFood = useCallback((initialName?: string) => {
    setIsCreatingCustom(true);
    if (initialName) {
      setCustomFood(prev => ({ ...prev, name: initialName }));
    }
  }, []);

  const startCustomFoodFromScan = useCallback((data: ExtractedNutritionData) => {
    setIsCreatingCustom(true);
    setCustomFood({
      name: data.name || '',
      serving_size: data.serving_size,
      calories: data.calories,
      protein_grams: data.protein_grams,
      carbs_grams: data.carbs_grams,
      fat_grams: data.fat_grams,
      fiber_grams: data.fiber_grams ?? undefined,
      sodium_mg: data.sodium_mg ?? undefined,
    });
  }, []);

  const cancelCustomFood = useCallback(() => {
    setIsCreatingCustom(false);
    setCustomFood(initialCustomFood);
  }, []);

  const updateCustomFood = useCallback((updates: Partial<CustomFoodData>) => {
    setCustomFood(prev => ({ ...prev, ...updates }));
  }, []);

  const createCustomFood = useCallback(async (): Promise<Food | null> => {
    if (!customFood.name.trim()) return null;
    
    const created = await addCustomFood({
      name: customFood.name.trim(),
      serving_size: customFood.serving_size,
      calories: customFood.calories,
      protein_grams: customFood.protein_grams,
      carbs_grams: customFood.carbs_grams,
      fat_grams: customFood.fat_grams,
      serving_unit: 'g',
    });
    
    return created;
  }, [customFood, addCustomFood]);

  return {
    // Search state
    query,
    setQuery,
    foods,
    loading,
    error,
    
    // Selection state
    selectedFood,
    handleSelectFood,
    clearSelection,
    
    // Custom food state
    isCreatingCustom,
    customFood,
    startCustomFood,
    startCustomFoodFromScan,
    cancelCustomFood,
    updateCustomFood,
    createCustomFood,
    
    // Adding state
    isAdding,
    setIsAdding,
    
    // Utilities
    resetState,
  };
}
