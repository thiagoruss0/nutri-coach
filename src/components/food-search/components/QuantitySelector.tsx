import { Food } from '@/hooks/useFoods';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getUnitLabel } from '../utils/unitHelpers';

interface QuantitySelectorProps {
  food: Food;
  inputMode: 'grams' | 'units';
  grams: number;
  units: number;
  effectiveGrams: number;
  onGramsChange: (value: number) => void;
  onUnitsChange: (value: number) => void;
  onIncrementGrams: () => void;
  onDecrementGrams: () => void;
  onIncrementUnits: () => void;
  onDecrementUnits: () => void;
}

export function QuantitySelector({
  food,
  inputMode,
  grams,
  units,
  effectiveGrams,
  onGramsChange,
  onUnitsChange,
  onIncrementGrams,
  onDecrementGrams,
  onIncrementUnits,
  onDecrementUnits,
}: QuantitySelectorProps) {
  const unitLabel = getUnitLabel(food);

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">
        Quantidade {inputMode === 'units' ? `(${unitLabel})` : '(gramas)'}
      </label>
      
      {inputMode === 'units' ? (
        <>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={onDecrementUnits}
              disabled={units <= 1}
            >
              -
            </Button>
            <Input
              type="number"
              value={units}
              onChange={(e) => onUnitsChange(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-24 text-center"
              step={1}
              min={1}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={onIncrementUnits}
            >
              +
            </Button>
            <span className="text-sm text-muted-foreground">
              {unitLabel}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            = {effectiveGrams}g ({units} × {food.serving_size}g cada)
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={onDecrementGrams}
              disabled={grams <= 1}
            >
              -
            </Button>
            <Input
              type="number"
              value={grams}
              onChange={(e) => onGramsChange(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-24 text-center"
              step={1}
              min={1}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={onIncrementGrams}
            >
              +
            </Button>
            <span className="text-sm text-muted-foreground">
              {food.serving_unit}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Porção padrão: {food.serving_size}{food.serving_unit}
          </p>
        </>
      )}
    </div>
  );
}
