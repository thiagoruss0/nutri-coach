import { useState, useMemo, useCallback, useEffect } from 'react';
import { Food } from '@/hooks/useFoods';
import { hasNaturalUnit } from '../utils/unitHelpers';
import { calculateEffectiveGrams, calculateMacros, CalculatedMacros } from '../utils/macroCalculations';

export function useQuantityCalculation(food: Food | null) {
  const [grams, setGrams] = useState(100);
  const [units, setUnits] = useState(1);
  const [inputMode, setInputMode] = useState<'grams' | 'units'>('grams');

  // Reset and configure when food changes
  useEffect(() => {
    if (food) {
      const hasUnit = hasNaturalUnit(food);
      setInputMode(hasUnit ? 'units' : 'grams');
      setUnits(1);
      setGrams(food.serving_size || 100);
    }
  }, [food]);

  const effectiveGrams = useMemo(() => 
    calculateEffectiveGrams(food, inputMode, grams, units),
    [food, inputMode, grams, units]
  );

  const calculatedMacros = useMemo((): CalculatedMacros | null => 
    calculateMacros(food, effectiveGrams),
    [food, effectiveGrams]
  );

  const showModeToggle = food && hasNaturalUnit(food);

  const incrementUnits = useCallback(() => {
    setUnits(prev => prev + 1);
  }, []);

  const decrementUnits = useCallback(() => {
    setUnits(prev => Math.max(1, prev - 1));
  }, []);

  const incrementGrams = useCallback(() => {
    setGrams(prev => prev + 10);
  }, []);

  const decrementGrams = useCallback(() => {
    setGrams(prev => Math.max(1, prev - 10));
  }, []);

  const reset = useCallback(() => {
    setGrams(100);
    setUnits(1);
    setInputMode('grams');
  }, []);

  return {
    grams,
    setGrams,
    units,
    setUnits,
    inputMode,
    setInputMode,
    effectiveGrams,
    calculatedMacros,
    showModeToggle,
    incrementUnits,
    decrementUnits,
    incrementGrams,
    decrementGrams,
    reset,
  };
}
