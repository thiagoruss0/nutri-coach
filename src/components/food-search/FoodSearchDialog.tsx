import { useCallback, useState } from 'react';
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
import { useNutritionScanner } from './hooks/useNutritionScanner';
import { useQuantityCalculation } from './hooks/useQuantityCalculation';
import { SearchInput } from './components/SearchInput';
import { FoodList } from './components/FoodList';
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

  const scanner = useNutritionScanner();
  const [isScanning, setIsScanning] = useState(false);
  const [isScanningBarcode, setIsScanningBarcode] = useState(false);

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

  const handleBarcodeProductFound = useCallback((product: BarcodeProduct) => {
    // Create a Food-like object from the barcode product and pre-fill the custom form
    startCustomFoodFromScan({
      name: product.brand ? `${product.name} - ${product.brand}` : product.name,
      serving_size: 100, // Open Food Facts data is per 100g
      serving_unit: product.serving_unit || 'g',
      calories: product.calories,
      protein_grams: product.protein_grams,
      carbs_grams: product.carbs_grams,
      fat_grams: product.fat_grams,
      fiber_grams: product.fiber_grams ?? null,
      sodium_mg: product.sodium_mg ?? null,
      confidence: 'high', // High confidence for API data
    });
    setIsScanningBarcode(false);
  }, [startCustomFoodFromScan]);

  const handleBarcodeNotFound = useCallback((_barcode: string) => {
    // Product not found in Open Food Facts, offer to scan label or create manually
    setIsScanningBarcode(false);
    toast.info('Produto não encontrado. Tente escanear a tabela nutricional.');
    setIsScanning(true); // Switch to label scanner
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
            <FoodList
              query={query}
              foods={foods}
              loading={loading}
              error={error}
              onSelectFood={handleSelectFood}
              onCreateCustom={handleStartCustomFood}
              onScanLabel={handleStartScanner}
              onScanBarcode={handleStartBarcodeScanner}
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
