import { X, ChevronDown, ChevronUp, Pencil, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MealFoodItem, MealItemTotals } from '@/hooks/useMealItems';
import { calcPercentVD } from '@/hooks/useFoods';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface MealFoodsListProps {
  items: MealFoodItem[];
  totals: MealItemTotals;
  plannedMacros?: {
    protein: number;
    carbs: number;
    fat: number;
    calories: number;
  };
  onRemoveItem: (itemId: string) => void;
  onUpdateGrams?: (itemId: string, newGrams: number) => Promise<boolean>;
  compact?: boolean;
}

export function MealFoodsList({
  items,
  totals,
  plannedMacros,
  onRemoveItem,
  onUpdateGrams,
  compact = false,
}: MealFoodsListProps) {
  const [expanded, setExpanded] = useState(!compact);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editGrams, setEditGrams] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  if (items.length === 0) {
    return (
      <div className="py-4 text-center text-muted-foreground text-sm">
        Nenhum alimento adicionado
      </div>
    );
  }

  const getMacroStatus = (consumed: number, planned: number) => {
    if (planned === 0) return 'neutral';
    const ratio = consumed / planned;
    if (ratio >= 0.95 && ratio <= 1.05) return 'ok';
    if (ratio >= 0.85 && ratio <= 1.15) return 'warning';
    return 'off';
  };

  const handleStartEdit = (item: MealFoodItem) => {
    setEditingItemId(item.id);
    setEditGrams(Math.round(item.serving_size));
  };

  const handleCancelEdit = () => {
    setEditingItemId(null);
    setEditGrams(0);
  };

  const handleSaveEdit = async () => {
    if (!editingItemId || !onUpdateGrams || editGrams <= 0) return;
    
    setSaving(true);
    const success = await onUpdateGrams(editingItemId, editGrams);
    setSaving(false);
    
    if (success) {
      toast({
        title: "Quantidade atualizada!",
        description: `Alterado para ${editGrams}g`,
      });
      setEditingItemId(null);
    } else {
      toast({
        title: "Erro ao atualizar",
        description: "Tente novamente",
        variant: "destructive",
      });
    }
  };

  const getPreviewMacros = (item: MealFoodItem) => {
    if (item.serving_size === 0) return null;
    const ratio = editGrams / item.serving_size;
    return {
      calories: Math.round(item.calories * ratio),
      protein: Math.round(item.protein_grams * ratio * 10) / 10,
      carbs: Math.round(item.carbs_grams * ratio * 10) / 10,
      fat: Math.round(item.fat_grams * ratio * 10) / 10,
    };
  };

  return (
    <div className="space-y-2">
      {/* Collapsible Header for compact mode */}
      {compact && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between p-2 hover:bg-accent rounded-md transition-colors"
        >
          <span className="text-sm font-medium">
            {items.length} {items.length === 1 ? 'alimento' : 'alimentos'}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
      )}

      {/* Items List */}
      {expanded && (
        <div className="space-y-1">
          {items.map((item) => {
            const isEditing = editingItemId === item.id;
            const preview = isEditing ? getPreviewMacros(item) : null;
            
            return (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.food_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {Math.round(item.serving_size)}g
                    <span className="mx-1">•</span>
                    {item.calories}kcal
                    <span className="mx-1">•</span>
                    {item.protein_grams}P
                    <span className="mx-1">•</span>
                    {item.carbs_grams}C
                    <span className="mx-1">•</span>
                    {item.fat_grams}G
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {onUpdateGrams && (
                    <Popover open={isEditing} onOpenChange={(open) => !open && handleCancelEdit()}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleStartEdit(item)}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3" align="end">
                        <div className="space-y-3">
                          <p className="text-sm font-medium">Editar quantidade</p>
                          
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setEditGrams(Math.max(1, editGrams - 10))}
                              disabled={editGrams <= 10}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <div className="flex-1 flex items-center gap-1">
                              <Input
                                type="number"
                                value={editGrams}
                                onChange={(e) => setEditGrams(Math.max(1, parseInt(e.target.value) || 1))}
                                className="h-8 text-center"
                                min={1}
                              />
                              <span className="text-sm text-muted-foreground">g</span>
                            </div>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setEditGrams(editGrams + 10)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>

                          {preview && (
                            <div className="p-2 rounded-md bg-muted text-xs space-y-1">
                              <p className="font-medium">Preview:</p>
                              <p className="text-muted-foreground">
                                {preview.calories} kcal • {preview.protein}P • {preview.carbs}C • {preview.fat}G
                              </p>
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={handleCancelEdit}
                              disabled={saving}
                            >
                              Cancelar
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={handleSaveEdit}
                              disabled={saving || editGrams <= 0}
                            >
                              {saving ? 'Salvando...' : 'Salvar'}
                            </Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => onRemoveItem(item.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Totals */}
      <div className="pt-2 border-t space-y-1">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Total:</span>
          <span className="font-bold">{Math.round(totals.calories)} kcal</span>
        </div>
        
        <div className="grid grid-cols-3 gap-2 text-xs">
          <MacroTotal
            label="Proteínas"
            value={totals.protein}
            planned={plannedMacros?.protein}
            status={plannedMacros ? getMacroStatus(totals.protein, plannedMacros.protein) : 'neutral'}
          />
          <MacroTotal
            label="Carbos"
            value={totals.carbs}
            planned={plannedMacros?.carbs}
            status={plannedMacros ? getMacroStatus(totals.carbs, plannedMacros.carbs) : 'neutral'}
          />
          <MacroTotal
            label="Gorduras"
            value={totals.fat}
            planned={plannedMacros?.fat}
            status={plannedMacros ? getMacroStatus(totals.fat, plannedMacros.fat) : 'neutral'}
          />
        </div>

        {/* %VD Summary */}
        <div className="flex gap-2 pt-1">
          <Badge variant="outline" className="text-xs">
            {calcPercentVD(totals.protein, 'protein')}% VD Prot
          </Badge>
          <Badge variant="outline" className="text-xs">
            {calcPercentVD(totals.carbs, 'carbs')}% VD Carb
          </Badge>
          <Badge variant="outline" className="text-xs">
            {calcPercentVD(totals.fat, 'fat')}% VD Gord
          </Badge>
        </div>
      </div>
    </div>
  );
}

interface MacroTotalProps {
  label: string;
  value: number;
  planned?: number;
  status: 'ok' | 'warning' | 'off' | 'neutral';
}

function MacroTotal({ label, value, planned, status }: MacroTotalProps) {
  const statusColors = {
    ok: 'text-green-600 dark:text-green-400',
    warning: 'text-yellow-600 dark:text-yellow-400',
    off: 'text-red-600 dark:text-red-400',
    neutral: 'text-muted-foreground',
  };

  return (
    <div className="text-center">
      <p className="text-muted-foreground">{label}</p>
      <p className={cn('font-medium', statusColors[status])}>
        {Math.round(value * 10) / 10}g
      </p>
      {planned !== undefined && (
        <p className="text-muted-foreground">/ {Math.round(planned)}g</p>
      )}
    </div>
  );
}
