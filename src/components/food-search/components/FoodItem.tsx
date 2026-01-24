import { Star } from 'lucide-react';
import { Food } from '@/hooks/useFoods';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FoodItemProps {
  food: Food;
  onSelect: (food: Food) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (foodId: string) => void;
}

export function FoodItem({ 
  food, 
  onSelect, 
  isFavorite = false,
  onToggleFavorite,
}: FoodItemProps) {
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite?.(food.id);
  };

  const handleSelect = (e: React.MouseEvent) => {
    e.preventDefault();
    onSelect(food);
  };

  return (
    <div className="relative group">
      <button
        onClick={handleSelect}
        className="w-full text-left p-3 pr-10 rounded-lg border border-border hover:bg-accent transition-colors"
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
      
      {onToggleFavorite && (
        <button
          onClick={handleFavoriteClick}
          className={cn(
            "absolute top-3 right-3 p-1 rounded-full transition-colors",
            "hover:bg-yellow-100 dark:hover:bg-yellow-900/30"
          )}
          aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
        >
          <Star 
            className={cn(
              "h-4 w-4 transition-colors",
              isFavorite 
                ? "fill-yellow-400 text-yellow-400" 
                : "text-muted-foreground/50 hover:text-yellow-400"
            )}
          />
        </button>
      )}
    </div>
  );
}
