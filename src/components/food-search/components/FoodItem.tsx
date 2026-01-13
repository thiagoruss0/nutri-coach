import { Food } from '@/hooks/useFoods';
import { Badge } from '@/components/ui/badge';

interface FoodItemProps {
  food: Food;
  onSelect: (food: Food) => void;
}

export function FoodItem({ food, onSelect }: FoodItemProps) {
  return (
    <button
      onClick={() => onSelect(food)}
      className="w-full text-left p-3 rounded-lg border border-border hover:bg-accent transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{food.name}</p>
          <p className="text-xs text-muted-foreground">
            {food.serving_description || `${food.serving_size}${food.serving_unit}`}
          </p>
        </div>
        {food.category && (
          <Badge variant="secondary" className="text-xs shrink-0">
            {food.category}
          </Badge>
        )}
      </div>
      <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
        <span>{food.calories} kcal</span>
        <span>{food.protein_grams}g P</span>
        <span>{food.carbs_grams}g C</span>
        <span>{food.fat_grams}g G</span>
      </div>
    </button>
  );
}
