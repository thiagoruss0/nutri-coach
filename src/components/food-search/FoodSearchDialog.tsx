import { useCallback } from 'react';
import { Apple } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Food } from '@/hooks/useFoods';
import { useFoodSearch } from './hooks/useFoodSearch';
import { useQuantityCalculation } from './hooks/useQuantityCalculation';
import { SearchInput } from './components/SearchInput';
import { FoodList } from './components/FoodList';
import { SelectedFoodDetails } from './components/SelectedFoodDetails';
import { CustomFoodForm } from './components/CustomFoodForm';
import { createLogger } from '@/utils/logger';

const log = createLogger('FoodSearch');

interface FoodSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectFood: (food: Food, quantity: number) => Promise<void> | void;
  mealLabel?: string;
}

export function FoodSearchDialog({
  open,
  onOpenChange,
  onSelectFood,
  mealLabel,
}: FoodSearchDialogProps) {
  const {
    query,
    setQuery,
    foods,
    loading,
    error,
    selectedFood,
    handleSelectFood,
    clearSelection,
    isCreatingCustom,
    customFood,
    startCustomFood,
    cancelCustomFood,
    updateCustomFood,
    createCustomFood,
    isAdding,
    setIsAdding,
    resetState,
  } = useFoodSearch();

  const {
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
    reset: resetQuantity,
  } = useQuantityCalculation(selectedFood);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    // Prevent closing while adding food
    if (isAdding && !nextOpen) return;
    
    if (!nextOpen) {
      resetState();
      resetQuantity();
    }
    onOpenChange(nextOpen);
  }, [isAdding, resetState, resetQuantity, onOpenChange]);

  const handleConfirmAdd = useCallback(async () => {
    if (selectedFood && !isAdding) {
      setIsAdding(true);
      try {
        await onSelectFood(selectedFood, effectiveGrams);
        resetState();
        resetQuantity();
        onOpenChange(false);
      } catch (error) {
        toast.error('Erro ao adicionar alimento. Tente novamente.');
        log.error('Error adding food:', error);
      } finally {
        setIsAdding(false);
      }
    }
  }, [selectedFood, effectiveGrams, onSelectFood, onOpenChange, isAdding, setIsAdding, resetState, resetQuantity]);

  const handleCreateAndAdd = useCallback(async () => {
    if (!customFood.name.trim() || isAdding) return;
    
    setIsAdding(true);
    try {
      const created = await createCustomFood();
      
      if (created) {
        await onSelectFood(created, customFood.serving_size);
        resetState();
        resetQuantity();
        onOpenChange(false);
      }
    } catch (error) {
      toast.error('Erro ao adicionar alimento. Tente novamente.');
      log.error('Error adding custom food:', error);
    } finally {
      setIsAdding(false);
    }
  }, [customFood, isAdding, createCustomFood, onSelectFood, onOpenChange, setIsAdding, resetState, resetQuantity]);

  const handleStartCustomFood = useCallback(() => {
    startCustomFood(query);
  }, [startCustomFood, query]);

  const handleRetry = useCallback(() => {
    if (query.length >= 2) {
      // Trigger a new search by clearing and resetting the query
      const currentQuery = query;
      setQuery('');
      setTimeout(() => setQuery(currentQuery), 0);
    }
  }, [query, setQuery]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Apple className="h-5 w-5" />
            Adicionar Alimento {mealLabel && `ao ${mealLabel}`}
          </DialogTitle>
        </DialogHeader>

        {isCreatingCustom ? (
          <CustomFoodForm
            customFood={customFood}
            isAdding={isAdding}
            onUpdate={updateCustomFood}
            onCancel={cancelCustomFood}
            onCreate={handleCreateAndAdd}
          />
        ) : !selectedFood ? (
          <>
            <SearchInput
              query={query}
              onQueryChange={setQuery}
              loading={loading}
            />
            <FoodList
              query={query}
              foods={foods}
              loading={loading}
              error={error}
              onSelectFood={handleSelectFood}
              onCreateCustom={handleStartCustomFood}
              onRetry={handleRetry}
            />
          </>
        ) : (
          <SelectedFoodDetails
            food={selectedFood}
            inputMode={inputMode}
            grams={grams}
            units={units}
            effectiveGrams={effectiveGrams}
            calculatedMacros={calculatedMacros}
            showModeToggle={showModeToggle}
            isAdding={isAdding}
            onModeChange={setInputMode}
            onGramsChange={setGrams}
            onUnitsChange={setUnits}
            onIncrementGrams={incrementGrams}
            onDecrementGrams={decrementGrams}
            onIncrementUnits={incrementUnits}
            onDecrementUnits={decrementUnits}
            onConfirm={handleConfirmAdd}
            onBack={clearSelection}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
