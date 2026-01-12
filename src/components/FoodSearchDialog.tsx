import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Loader2, Apple, X, Utensils } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { useFoods, Food, calcPercentVD } from '@/hooks/useFoods';
import { cn } from '@/lib/utils';

interface FoodSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectFood: (food: Food, quantity: number) => Promise<void> | void;
  mealLabel?: string;
}

// Detecta se serving_description indica unidade contável
const hasNaturalUnit = (food: Food): boolean => {
  const desc = food.serving_description?.toLowerCase() || '';
  return desc.includes('unidade') || 
         desc.includes('fatia') || 
         desc.includes('colher') || 
         desc.includes('xícara') ||
         desc.includes('copo') ||
         desc.includes('clara') ||
         desc.includes('gema') ||
         desc.includes('scoop') ||
         desc.includes('sachê') ||
         desc.includes('porção');
};

// Extrai a unidade do serving_description
const getUnitLabel = (food: Food): string => {
  const desc = food.serving_description?.toLowerCase() || '';
  if (desc.includes('unidade')) return 'unidade(s)';
  if (desc.includes('fatia')) return 'fatia(s)';
  if (desc.includes('colher')) return 'colher(es)';
  if (desc.includes('xícara')) return 'xícara(s)';
  if (desc.includes('copo')) return 'copo(s)';
  if (desc.includes('clara')) return 'clara(s)';
  if (desc.includes('gema')) return 'gema(s)';
  if (desc.includes('scoop')) return 'scoop(s)';
  if (desc.includes('sachê')) return 'sachê(s)';
  if (desc.includes('porção')) return 'porção(ões)';
  return 'porção(ões)';
};

// Extrai o label singular para exibição
const getUnitLabelSingular = (food: Food): string => {
  const desc = food.serving_description?.toLowerCase() || '';
  if (desc.includes('unidade')) return 'unidade';
  if (desc.includes('fatia')) return 'fatia';
  if (desc.includes('colher')) return 'colher';
  if (desc.includes('xícara')) return 'xícara';
  if (desc.includes('copo')) return 'copo';
  if (desc.includes('clara')) return 'clara';
  if (desc.includes('gema')) return 'gema';
  if (desc.includes('scoop')) return 'scoop';
  if (desc.includes('sachê')) return 'sachê';
  if (desc.includes('porção')) return 'porção';
  return 'porção';
};

export function FoodSearchDialog({
  open,
  onOpenChange,
  onSelectFood,
  mealLabel,
}: FoodSearchDialogProps) {
  const { foods, loading, error, searchFoods, addCustomFood } = useFoods();
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [grams, setGrams] = useState(100);
  const [isAdding, setIsAdding] = useState(false);
  const [inputMode, setInputMode] = useState<'grams' | 'units'>('grams');
  const [units, setUnits] = useState(1);
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [customFood, setCustomFood] = useState({
    name: '',
    serving_size: 100,
    calories: 0,
    protein_grams: 0,
    carbs_grams: 0,
    fat_grams: 0,
  });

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
    const hasUnit = hasNaturalUnit(food);
    setInputMode(hasUnit ? 'units' : 'grams');
    setUnits(1);
    setGrams(food.serving_size || 100);
  }, []);

  // Calcula gramas baseado no modo
  const effectiveGrams = selectedFood 
    ? (inputMode === 'units' ? units * selectedFood.serving_size : grams)
    : 0;

  const handleConfirmAdd = useCallback(async () => {
    if (selectedFood && !isAdding) {
      setIsAdding(true);
      try {
        await onSelectFood(selectedFood, effectiveGrams);
        setSelectedFood(null);
        setQuery('');
        setGrams(100);
        setUnits(1);
        setInputMode('grams');
        onOpenChange(false);
      } finally {
        setIsAdding(false);
      }
    }
  }, [selectedFood, effectiveGrams, onSelectFood, onOpenChange, isAdding]);

  const handleOpenChange = (nextOpen: boolean) => {
    // Prevent closing while adding food
    if (isAdding && !nextOpen) return;
    
    if (!nextOpen) {
      setSelectedFood(null);
      setQuery('');
      setGrams(100);
      setUnits(1);
      setInputMode('grams');
      setIsCreatingCustom(false);
      setCustomFood({
        name: '',
        serving_size: 100,
        calories: 0,
        protein_grams: 0,
        carbs_grams: 0,
        fat_grams: 0,
      });
    }
    onOpenChange(nextOpen);
  };

  const handleCreateAndAdd = useCallback(async () => {
    if (!customFood.name.trim() || isAdding) return;
    
    setIsAdding(true);
    try {
      const created = await addCustomFood({
        name: customFood.name.trim(),
        serving_size: customFood.serving_size,
        calories: customFood.calories,
        protein_grams: customFood.protein_grams,
        carbs_grams: customFood.carbs_grams,
        fat_grams: customFood.fat_grams,
        serving_unit: 'g',
      });
      
      if (created) {
        await onSelectFood(created, customFood.serving_size);
        setIsCreatingCustom(false);
        setCustomFood({
          name: '',
          serving_size: 100,
          calories: 0,
          protein_grams: 0,
          carbs_grams: 0,
          fat_grams: 0,
        });
        setQuery('');
        onOpenChange(false);
      }
    } finally {
      setIsAdding(false);
    }
  }, [customFood, isAdding, addCustomFood, onSelectFood, onOpenChange]);

  // Calculate multiplier based on effective grams vs serving size
  const multiplier = selectedFood ? effectiveGrams / selectedFood.serving_size : 1;
  
  const calculatedMacros = selectedFood ? {
    calories: Math.round(selectedFood.calories * multiplier),
    protein: Math.round(selectedFood.protein_grams * multiplier * 10) / 10,
    carbs: Math.round(selectedFood.carbs_grams * multiplier * 10) / 10,
    fat: Math.round(selectedFood.fat_grams * multiplier * 10) / 10,
  } : null;

  const showModeToggle = selectedFood && hasNaturalUnit(selectedFood);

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
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Utensils className="h-5 w-5 text-primary" />
                <p className="font-medium">Criar Alimento Personalizado</p>
              </div>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setIsCreatingCustom(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="custom-name">Nome do alimento</Label>
                <Input
                  id="custom-name"
                  placeholder="Ex: Whey Protein Isolado"
                  value={customFood.name}
                  onChange={(e) => setCustomFood(prev => ({ ...prev, name: e.target.value }))}
                  autoFocus
                />
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="custom-serving">Porção (g)</Label>
                <Input
                  id="custom-serving"
                  type="number"
                  placeholder="100"
                  value={customFood.serving_size || ''}
                  onChange={(e) => setCustomFood(prev => ({ ...prev, serving_size: parseInt(e.target.value) || 0 }))}
                  min={1}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="custom-calories">Calorias (kcal)</Label>
                  <Input
                    id="custom-calories"
                    type="number"
                    placeholder="0"
                    value={customFood.calories || ''}
                    onChange={(e) => setCustomFood(prev => ({ ...prev, calories: parseInt(e.target.value) || 0 }))}
                    min={0}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-protein">Proteínas (g)</Label>
                  <Input
                    id="custom-protein"
                    type="number"
                    placeholder="0"
                    value={customFood.protein_grams || ''}
                    onChange={(e) => setCustomFood(prev => ({ ...prev, protein_grams: parseFloat(e.target.value) || 0 }))}
                    min={0}
                    step="0.1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-carbs">Carboidratos (g)</Label>
                  <Input
                    id="custom-carbs"
                    type="number"
                    placeholder="0"
                    value={customFood.carbs_grams || ''}
                    onChange={(e) => setCustomFood(prev => ({ ...prev, carbs_grams: parseFloat(e.target.value) || 0 }))}
                    min={0}
                    step="0.1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-fat">Gorduras (g)</Label>
                  <Input
                    id="custom-fat"
                    type="number"
                    placeholder="0"
                    value={customFood.fat_grams || ''}
                    onChange={(e) => setCustomFood(prev => ({ ...prev, fat_grams: parseFloat(e.target.value) || 0 }))}
                    min={0}
                    step="0.1"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsCreatingCustom(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleCreateAndAdd}
                disabled={isAdding || !customFood.name.trim()}
              >
                {isAdding ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                {isAdding ? 'Criando...' : 'Criar e Adicionar'}
              </Button>
            </div>
          </div>
        ) : !selectedFood ? (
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
              {query.length >= 2 && foods.length > 0 && !loading && (
                <p className="text-xs text-muted-foreground mb-2">
                  {foods.length} resultado{foods.length !== 1 ? 's' : ''} encontrado{foods.length !== 1 ? 's' : ''}
                </p>
              )}
              <ScrollArea className="h-[350px] border rounded-md">
                {query.length < 2 ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">
                    Digite pelo menos 2 caracteres para buscar
                  </div>
                ) : error ? (
                  <div className="py-8 text-center text-destructive text-sm">
                    Erro ao buscar alimentos. Tente novamente.
                  </div>
                ) : loading ? (
                  <div className="py-8 text-center text-muted-foreground text-sm">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Buscando alimentos...
                  </div>
                ) : foods.length === 0 ? (
                  <div className="py-8 text-center space-y-4">
                    <p className="text-muted-foreground text-sm">
                      Nenhum alimento encontrado para "{query}"
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsCreatingCustom(true);
                        setCustomFood(prev => ({ ...prev, name: query }));
                      }}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Criar alimento personalizado
                    </Button>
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

              {/* Mode Toggle (Units vs Grams) */}
              {showModeToggle && (
                <div className="flex rounded-lg border p-1 bg-muted">
                  <button
                    className={cn(
                      "flex-1 px-3 py-1.5 text-sm rounded-md transition-colors",
                      inputMode === 'units' 
                        ? "bg-background shadow-sm font-medium" 
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setInputMode('units')}
                  >
                    {getUnitLabelSingular(selectedFood).charAt(0).toUpperCase() + getUnitLabelSingular(selectedFood).slice(1)}(s)
                  </button>
                  <button
                    className={cn(
                      "flex-1 px-3 py-1.5 text-sm rounded-md transition-colors",
                      inputMode === 'grams' 
                        ? "bg-background shadow-sm font-medium" 
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setInputMode('grams')}
                  >
                    Gramas
                  </button>
                </div>
              )}

              {/* Quantity Selector */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Quantidade {inputMode === 'units' ? `(${getUnitLabel(selectedFood)})` : '(gramas)'}
                </label>
                
                {inputMode === 'units' ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setUnits(Math.max(1, units - 1))}
                        disabled={units <= 1}
                      >
                        -
                      </Button>
                      <Input
                        type="number"
                        value={units}
                        onChange={(e) => setUnits(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-24 text-center"
                        step={1}
                        min={1}
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setUnits(units + 1)}
                      >
                        +
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        {getUnitLabel(selectedFood)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      = {effectiveGrams}g ({units} × {selectedFood.serving_size}g cada)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setGrams(Math.max(1, grams - 10))}
                        disabled={grams <= 1}
                      >
                        -
                      </Button>
                      <Input
                        type="number"
                        value={grams}
                        onChange={(e) => setGrams(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-24 text-center"
                        step={1}
                        min={1}
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setGrams(grams + 10)}
                      >
                        +
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        {selectedFood.serving_unit}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Porção padrão: {selectedFood.serving_size}{selectedFood.serving_unit}
                    </p>
                  </>
                )}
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
