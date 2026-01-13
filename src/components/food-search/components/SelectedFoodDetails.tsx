import { Loader2, Plus, X } from 'lucide-react';
import { Food } from '@/hooks/useFoods';
import { Button } from '@/components/ui/button';
import { ModeToggle } from './ModeToggle';
import { QuantitySelector } from './QuantitySelector';
import { MacroPreview } from './MacroPreview';
import { getUnitLabelSingular } from '../utils/unitHelpers';
import { CalculatedMacros } from '../utils/macroCalculations';

interface SelectedFoodDetailsProps {
  food: Food;
  inputMode: 'grams' | 'units';
  grams: number;
  units: number;
  effectiveGrams: number;
  calculatedMacros: CalculatedMacros | null;
  showModeToggle: boolean;
  isAdding: boolean;
  onModeChange: (mode: 'grams' | 'units') => void;
  onGramsChange: (value: number) => void;
  onUnitsChange: (value: number) => void;
  onIncrementGrams: () => void;
  onDecrementGrams: () => void;
  onIncrementUnits: () => void;
  onDecrementUnits: () => void;
  onConfirm: () => void;
  onBack: () => void;
}

export function SelectedFoodDetails({
  food,
  inputMode,
  grams,
  units,
  effectiveGrams,
  calculatedMacros,
  showModeToggle,
  isAdding,
  onModeChange,
  onGramsChange,
  onUnitsChange,
  onIncrementGrams,
  onDecrementGrams,
  onIncrementUnits,
  onDecrementUnits,
  onConfirm,
  onBack,
}: SelectedFoodDetailsProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{food.name}</p>
          <p className="text-sm text-muted-foreground">
            {food.serving_description || `${food.serving_size}${food.serving_unit}`}
          </p>
        </div>
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onBack}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {showModeToggle && (
        <ModeToggle
          inputMode={inputMode}
          unitLabel={getUnitLabelSingular(food)}
          onModeChange={onModeChange}
        />
      )}

      <QuantitySelector
        food={food}
        inputMode={inputMode}
        grams={grams}
        units={units}
        effectiveGrams={effectiveGrams}
        onGramsChange={onGramsChange}
        onUnitsChange={onUnitsChange}
        onIncrementGrams={onIncrementGrams}
        onDecrementGrams={onDecrementGrams}
        onIncrementUnits={onIncrementUnits}
        onDecrementUnits={onDecrementUnits}
      />

      {calculatedMacros && (
        <MacroPreview macros={calculatedMacros} />
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={onBack}
        >
          Voltar
        </Button>
        <Button
          className="flex-1"
          onClick={onConfirm}
          disabled={isAdding}
        >
          {isAdding ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Plus className="h-4 w-4 mr-2" />
          )}
          {isAdding ? 'Adicionando...' : 'Adicionar'}
        </Button>
      </div>
    </div>
  );
}
