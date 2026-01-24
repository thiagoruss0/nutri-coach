import { useCallback, useMemo, useState } from 'react';
import { Apple } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Food, useFoods } from '@/hooks/useFoods';
import { useFoodFavorites } from '@/hooks/useFoodFavorites';
import { useFoodSearch } from './hooks/useFoodSearch';
import { useNutritionScanner } from './hooks/useNutritionScanner';
import { useQuantityCalculation } from './hooks/useQuantityCalculation';
import { SearchInput } from './components/SearchInput';
import { FoodList } from './components/FoodList';
import { FavoritesList } from './components/FavoritesList';
import { SelectedFoodDetails } from './components/SelectedFoodDetails';
import { CustomFoodForm } from './components/CustomFoodForm';
import { NutritionLabelScanner } from './components/NutritionLabelScanner';
import { BarcodeScanner } from './components/BarcodeScanner';
import { BarcodeProduct } from './hooks/useBarcodeScanner';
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
    startCustomFoodFromScan,
    cancelCustomFood,
    updateCustomFood,
    createCustomFood,
    isAdding,
    setIsAdding,
    resetState,
  } = useFoodSearch();

  const { addCustomFood } = useFoods();
  const { favoriteFoods, isLoading: loadingFavorites, isFavorite, toggleFavorite } = useFoodFavorites();
  const scanner = useNutritionScanner();
  const [isScanning, setIsScanning] = useState(false);
  const [isScanningBarcode, setIsScanningBarcode] = useState(false);
  const [isSavingBarcode, setIsSavingBarcode] = useState(false);

  // Sort foods: favorites first - use favorites array instead of isFavorite function for stable reference
  const favoriteIds = useMemo(() => {
    return new Set(favoriteFoods.map(f => f.id));
  }, [favoriteFoods]);

  const sortedFoods = useMemo(() => {
    return [...foods].sort((a, b) => {
      const aFav = favoriteIds.has(a.id);
      const bFav = favoriteIds.has(b.id);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;
      return 0;
    });
  }, [foods, favoriteIds]);

  const hasQuery = query.length >= 2;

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
    // Prevent closing while adding food or analyzing
    if ((isAdding || scanner.isAnalyzing) && !nextOpen) return;
    
    if (!nextOpen) {
      resetState();
      resetQuantity();
      scanner.reset();
      setIsScanning(false);
      setIsScanningBarcode(false);
    }
    onOpenChange(nextOpen);
  }, [isAdding, scanner.isAnalyzing, resetState, resetQuantity, scanner, onOpenChange]);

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

  const handleStartScanner = useCallback(() => {
    setIsScanning(true);
  }, []);

  const handleCancelScanner = useCallback(() => {
    setIsScanning(false);
    scanner.reset();
  }, [scanner]);

  const handleUseScanData = useCallback((data: Parameters<typeof startCustomFoodFromScan>[0]) => {
    startCustomFoodFromScan(data);
    setIsScanning(false);
    scanner.reset();
  }, [startCustomFoodFromScan, scanner]);

  const handleRetry = useCallback(() => {
    if (query.length >= 2) {
      // Trigger a new search by clearing and resetting the query
      const currentQuery = query;
      setQuery('');
      setTimeout(() => setQuery(currentQuery), 0);
    }
  }, [query, setQuery]);

  // Barcode scanner handlers
  const handleStartBarcodeScanner = useCallback(() => {
    setIsScanningBarcode(true);
  }, []);

  const handleCancelBarcodeScanner = useCallback(() => {
    setIsScanningBarcode(false);
  }, []);

  const handleBarcodeProductFound = useCallback(async (product: BarcodeProduct) => {
    // If the product came from Open Food Facts, save it to the local database
    if (product.source === 'openfoodfacts') {
      setIsSavingBarcode(true);
      try {
        const savedFood = await addCustomFood({
          name: product.brand ? `${product.name} - ${product.brand}` : product.name,
          serving_size: product.serving_size,
          serving_unit: product.serving_unit || 'g',
          calories: product.calories,
          protein_grams: product.protein_grams,
          carbs_grams: product.carbs_grams,
          fat_grams: product.fat_grams,
          fiber_grams: product.fiber_grams,
          sodium_mg: product.sodium_mg,
          barcode: product.barcode,
          source: 'openfoodfacts',
        });

        if (savedFood) {
          log.log(`Saved barcode product to local DB: ${product.barcode}`);
          toast.success('Produto salvo no banco de dados local');
          // Select the saved food directly
          handleSelectFood(savedFood);
          setIsScanningBarcode(false);
          return;
        }
      } catch (err) {
        log.error('Error saving barcode product:', err);
        // Continue with form pre-fill as fallback
      } finally {
        setIsSavingBarcode(false);
      }
    }

    // For local products or if saving failed, use the product directly
    if (product.source === 'local') {
      // Product already exists in DB, create a Food-like object
      const localFood: Food = {
        id: '', // Will be fetched
        name: product.brand ? `${product.name} - ${product.brand}` : product.name,
        category: null,
        serving_size: product.serving_size,
        serving_unit: product.serving_unit || 'g',
        serving_description: null,
        calories: product.calories,
        protein_grams: product.protein_grams,
        carbs_grams: product.carbs_grams,
        fat_grams: product.fat_grams,
        fiber_grams: product.fiber_grams ?? null,
        sodium_mg: product.sodium_mg ?? null,
        source: 'openfoodfacts',
        user_id: null,
      };
      handleSelectFood(localFood);
      setIsScanningBarcode(false);
      return;
    }

    // Fallback: pre-fill form
    startCustomFoodFromScan({
      name: product.brand ? `${product.name} - ${product.brand}` : product.name,
      serving_size: 100,
      serving_unit: product.serving_unit || 'g',
      calories: product.calories,
      protein_grams: product.protein_grams,
      carbs_grams: product.carbs_grams,
      fat_grams: product.fat_grams,
      fiber_grams: product.fiber_grams ?? null,
      sodium_mg: product.sodium_mg ?? null,
      confidence: 'high',
    });
    setIsScanningBarcode(false);
  }, [addCustomFood, handleSelectFood, startCustomFoodFromScan]);

  const handleBarcodeNotFound = useCallback((_barcode: string) => {
    setIsScanningBarcode(false);
    toast.info('Produto não encontrado. Tente escanear a tabela nutricional.');
    setIsScanning(true);
  }, []);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Apple className="h-5 w-5" />
            Adicionar Alimento {mealLabel && `ao ${mealLabel}`}
          </DialogTitle>
        </DialogHeader>

        {isScanningBarcode ? (
          <BarcodeScanner
            onProductFound={handleBarcodeProductFound}
            onNotFound={handleBarcodeNotFound}
            onCancel={handleCancelBarcodeScanner}
          />
        ) : isScanning ? (
          <NutritionLabelScanner
            isCapturing={scanner.isCapturing}
            isAnalyzing={scanner.isAnalyzing}
            capturedImage={scanner.capturedImage}
            extractedData={scanner.extractedData}
            error={scanner.error}
            onCapture={scanner.captureImage}
            onAnalyze={scanner.analyzeImage}
            onClear={scanner.clearCapture}
            onUseData={handleUseScanData}
            onCancel={handleCancelScanner}
          />
        ) : isCreatingCustom ? (
          <CustomFoodForm
            customFood={customFood}
            isAdding={isAdding}
            onUpdate={updateCustomFood}
            onCancel={cancelCustomFood}
            onCreate={handleCreateAndAdd}
            isFromScan={Boolean(customFood.fiber_grams !== undefined || customFood.sodium_mg !== undefined)}
          />
        ) : !selectedFood ? (
          <>
            <SearchInput
              query={query}
              onQueryChange={setQuery}
              loading={loading}
            />
            {!hasQuery ? (
              <FavoritesList
                favorites={favoriteFoods}
                isLoading={loadingFavorites}
                onSelectFood={handleSelectFood}
                onToggleFavorite={toggleFavorite}
              />
            ) : (
              <FoodList
                query={query}
                foods={sortedFoods}
                loading={loading}
                error={error}
                onSelectFood={handleSelectFood}
                onCreateCustom={handleStartCustomFood}
                onScanLabel={handleStartScanner}
                onScanBarcode={handleStartBarcodeScanner}
                onRetry={handleRetry}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
              />
            )}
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
            isFavorite={isFavorite(selectedFood.id)}
            onModeChange={setInputMode}
            onGramsChange={setGrams}
            onUnitsChange={setUnits}
            onIncrementGrams={incrementGrams}
            onDecrementGrams={decrementGrams}
            onIncrementUnits={incrementUnits}
            onDecrementUnits={decrementUnits}
            onConfirm={handleConfirmAdd}
            onBack={clearSelection}
            onToggleFavorite={toggleFavorite}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
