import { Star } from 'lucide-react';
import { Food } from '@/hooks/useFoods';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { FoodItem } from './FoodItem';

interface FavoritesListProps {
  favorites: Food[];
  isLoading: boolean;
  onSelectFood: (food: Food) => void;
  onToggleFavorite: (foodId: string) => void;
}

export function FavoritesList({
  favorites,
  isLoading,
  onSelectFood,
  onToggleFavorite,
}: FavoritesListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-yellow-400" />
          <span className="text-sm font-medium">Favoritos</span>
        </div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground text-sm">
        <Star className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
        <p>Nenhum alimento favorito ainda</p>
        <p className="text-xs mt-1">
          Toque na ⭐ ao lado de um alimento para salvá-lo aqui
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center gap-2 mb-2 px-1">
        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
        <span className="text-sm font-medium">Favoritos</span>
        <span className="text-xs text-muted-foreground">
          ({favorites.length})
        </span>
      </div>
      <ScrollArea className="h-[350px] border rounded-md">
        <div className="space-y-2 p-2">
          {favorites.map((food) => (
            <FoodItem
              key={food.id}
              food={food}
              onSelect={onSelectFood}
              isFavorite={true}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
