import { useState, useEffect, useCallback } from 'react';
import { Food, useFoods } from '@/hooks/useFoods';
import { hasNaturalUnit } from '../utils/unitHelpers';

interface CustomFoodData {
  name: string;
  serving_size: number;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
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
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length >= 2) {
        searchFoods(query);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, searchFoods]);

  const handleSelectFood = useCallback((food: Food) => {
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
