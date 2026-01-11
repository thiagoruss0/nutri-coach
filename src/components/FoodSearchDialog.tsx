import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Loader2, Apple, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useFoods, Food, calcPercentVD } from '@/hooks/useFoods';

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
  const { foods, loading, searchFoods } = useFoods();
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length >= 2) {
        searchFoods(query);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, searchFoods]);

  const handleSelectFood = useCallback((food: Food) => {
    setSelectedFood(food);
    setQuantity(1);
  }, []);

  const handleConfirmAdd = useCallback(async () => {
    if (selectedFood && !isAdding) {
      setIsAdding(true);
      try {
        await onSelectFood(selectedFood, quantity);
        setSelectedFood(null);
        setQuery('');
        setQuantity(1);
        onOpenChange(false);
      } finally {
        setIsAdding(false);
      }
    }
  }, [selectedFood, quantity, onSelectFood, onOpenChange, isAdding]);

  const handleClose = () => {
    setSelectedFood(null);
    setQuery('');
    setQuantity(1);
    onOpenChange(false);
  };

  const calculatedMacros = selectedFood ? {
    calories: Math.round(selectedFood.calories * quantity),
    protein: Math.round(selectedFood.protein_grams * quantity * 10) / 10,
    carbs: Math.round(selectedFood.carbs_grams * quantity * 10) / 10,
    fat: Math.round(selectedFood.fat_grams * quantity * 10) / 10,
  } : null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Apple className="h-5 w-5" />
            Adicionar Alimento {mealLabel && `ao ${mealLabel}`}
          </DialogTitle>
        </DialogHeader>

        {!selectedFood ? (
          <>
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Procurar por alimento"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10"
                autoFocus
              />
              {loading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>

            {/* Results List */}
            <div className="flex flex-col min-h-0 flex-1">
              {query.length >= 2 && foods.length > 0 && (
                <p className="text-xs text-muted-foreground mb-2">
                  {foods.length} resultado{foods.length !== 1 ? 's' : ''} encontrado{foods.length !== 1 ? 's' : ''}
                </p>
              )}
              <ScrollArea className="h-[350px] border rounded-md">
                {query.length < 2 ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">
                    Digite pelo menos 2 caracteres para buscar
                  </div>
                ) : foods.length === 0 && !loading ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">
                    Nenhum alimento encontrado
                  </div>
                ) : (
                  <div className="space-y-2 p-2">
                    {foods.map((food) => (
                      <button
                        key={food.id}
                        onClick={() => handleSelectFood(food)}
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
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </>
        ) : (
          <>
            {/* Selected Food Detail */}
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{selectedFood.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedFood.serving_description || `${selectedFood.serving_size}${selectedFood.serving_unit}`}
                  </p>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setSelectedFood(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Quantity Selector */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade (porções)</label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(Math.max(0.25, quantity - 0.25))}
                    disabled={quantity <= 0.25}
                  >
                    -
                  </Button>
                  <Input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(0.25, parseFloat(e.target.value) || 0.25))}
                    className="w-24 text-center"
                    step={0.25}
                    min={0.25}
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity(quantity + 0.25)}
                  >
                    +
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    = {Math.round(selectedFood.serving_size * quantity)}
                    {selectedFood.serving_unit}
                  </span>
                </div>
              </div>

              {/* Calculated Macros Preview */}
              {calculatedMacros && (
                <div className="p-4 rounded-lg bg-muted space-y-3">
                  <p className="text-sm font-medium">Valores nutricionais:</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span>Calorias:</span>
                      <span className="font-medium">{calculatedMacros.calories} kcal</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>%VD:</span>
                      <span>{calcPercentVD(calculatedMacros.calories, 'calories')}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Proteínas:</span>
                      <span className="font-medium">{calculatedMacros.protein}g</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>%VD:</span>
                      <span>{calcPercentVD(calculatedMacros.protein, 'protein')}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Carboidratos:</span>
                      <span className="font-medium">{calculatedMacros.carbs}g</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>%VD:</span>
                      <span>{calcPercentVD(calculatedMacros.carbs, 'carbs')}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gorduras:</span>
                      <span className="font-medium">{calculatedMacros.fat}g</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>%VD:</span>
                      <span>{calcPercentVD(calculatedMacros.fat, 'fat')}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setSelectedFood(null)}
                >
                  Voltar
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleConfirmAdd}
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
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
