import { Loader2, Plus, RefreshCw, Camera, Barcode } from 'lucide-react';
import { Food } from '@/hooks/useFoods';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { FoodItem } from './FoodItem';

interface FoodListProps {
  query: string;
  foods: Food[];
  loading: boolean;
  error: string | null;
  onSelectFood: (food: Food) => void;
  onCreateCustom: () => void;
  onScanLabel?: () => void;
  onScanBarcode?: () => void;
  onRetry?: () => void;
  isFavorite?: (foodId: string) => boolean;
  onToggleFavorite?: (foodId: string) => void;
}

export function FoodList({ 
  query, 
  foods, 
  loading, 
  error, 
  onSelectFood, 
  onCreateCustom,
  onScanLabel,
  onScanBarcode,
  onRetry,
  isFavorite,
  onToggleFavorite,
}: FoodListProps) {
  const hasQuery = query.length >= 2;
  const hasResults = foods.length > 0;

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {hasQuery && hasResults && !loading && (
        <p className="text-xs text-muted-foreground mb-2">
          {foods.length} resultado{foods.length !== 1 ? 's' : ''} encontrado{foods.length !== 1 ? 's' : ''}
        </p>
      )}
      <ScrollArea className="h-[350px] border rounded-md">
        {!hasQuery ? (
          <div className="py-8 text-center text-muted-foreground text-sm">
            Digite pelo menos 2 caracteres para buscar
          </div>
        ) : error ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-destructive text-sm">
              Erro ao buscar alimentos.
            </p>
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Tentar novamente
              </Button>
            )}
          </div>
        ) : loading ? (
          <div className="py-8 text-center text-muted-foreground text-sm">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
            Buscando alimentos...
          </div>
        ) : !hasResults ? (
          <div className="py-8 text-center space-y-4">
            <p className="text-muted-foreground text-sm">
              Nenhum alimento encontrado para "{query}"
            </p>
            <div className="flex flex-col gap-2 px-4">
              {onScanBarcode && (
                <Button
                  variant="default"
                  onClick={onScanBarcode}
                  className="gap-2"
                >
                  <Barcode className="h-4 w-4" />
                  Escanear código de barras
                </Button>
              )}
              {onScanLabel && (
                <Button
                  variant="secondary"
                  onClick={onScanLabel}
                  className="gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Escanear tabela nutricional
                </Button>
              )}
              <Button
                variant="outline"
                onClick={onCreateCustom}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Criar manualmente
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 p-2">
            {foods.map((food) => (
              <FoodItem 
                key={food.id} 
                food={food} 
                onSelect={onSelectFood}
                isFavorite={isFavorite?.(food.id)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
