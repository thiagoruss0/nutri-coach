import { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, Copy, Loader2, AlertTriangle, Coffee, Utensils, Apple, Moon, Dumbbell, Cookie, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MealType, ConsumedMeal } from '@/hooks/useConsumedMeals';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

interface CopyMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDate: string;
  targetMealType: MealType;
  mealLabel: string;
  supperEnabled?: boolean;
  onCopyComplete?: () => void;
}

const mealLabels: Record<MealType, { label: string; icon: React.ElementType }> = {
  post_workout: { label: 'Pós-Treino', icon: Dumbbell },
  breakfast: { label: 'Café da Manhã', icon: Coffee },
  lunch: { label: 'Almoço', icon: Utensils },
  snack: { label: 'Lanche', icon: Apple },
  dinner: { label: 'Jantar', icon: Moon },
  supper: { label: 'Ceia', icon: Cookie },
};

interface SourceMealData {
  id: string;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  notes: string | null;
  itemsCount: number;
}

export function CopyMealDialog({
  open,
  onOpenChange,
  currentDate,
  targetMealType,
  mealLabel,
  supperEnabled = false,
  onCopyComplete,
}: CopyMealDialogProps) {
  const { user } = useAuth();
  const [sourceMealType, setSourceMealType] = useState<MealType>(targetMealType);
  const [sourceDate, setSourceDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [copying, setCopying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sourceMealData, setSourceMealData] = useState<SourceMealData | null>(null);

  // Reset when dialog opens
  useEffect(() => {
    if (open) {
      setSourceMealType(targetMealType);
      setSourceDate(undefined);
      setSourceMealData(null);
    }
  }, [open, targetMealType]);

  // Available meal types based on supper setting
  const availableMealTypes = useMemo(() => {
    const allTypes: MealType[] = ['post_workout', 'breakfast', 'lunch', 'snack', 'dinner'];
    if (supperEnabled) {
      allTypes.push('supper');
    }
    return allTypes;
  }, [supperEnabled]);

  // Fetch source meal data when date and meal type are selected
  useEffect(() => {
    const fetchSourceMeal = async () => {
      if (!user || !sourceDate) {
        setSourceMealData(null);
        return;
      }

      const sourceDateString = format(sourceDate, 'yyyy-MM-dd');
      
      // Don't fetch if same date and same meal type
      if (sourceDateString === currentDate && sourceMealType === targetMealType) {
        setSourceMealData(null);
        return;
      }

      setLoading(true);

      try {
        // Fetch the meal
        const { data: meal, error: mealError } = await supabase
          .from('consumed_meals')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', sourceDateString)
          .eq('meal_type', sourceMealType)
          .maybeSingle();

        if (mealError) throw mealError;

        if (!meal) {
          setSourceMealData(null);
          setLoading(false);
          return;
        }

        // Fetch items count
        const { count, error: countError } = await supabase
          .from('meal_food_items')
          .select('id', { count: 'exact', head: true })
          .eq('consumed_meal_id', meal.id);

        if (countError) throw countError;

        setSourceMealData({
          id: meal.id,
          protein_grams: meal.protein_grams,
          carbs_grams: meal.carbs_grams,
          fat_grams: meal.fat_grams,
          notes: meal.notes,
          itemsCount: count || 0,
        });
      } catch (error) {
        console.error('Error fetching source meal:', error);
        setSourceMealData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchSourceMeal();
  }, [user, sourceDate, sourceMealType, currentDate, targetMealType]);

  const sourceDateString = sourceDate ? format(sourceDate, 'yyyy-MM-dd') : null;
  const isSameTarget = sourceDateString === currentDate && sourceMealType === targetMealType;
  const canCopy = sourceDate && sourceMealData && !isSameTarget;

  const handleCopy = async () => {
    if (!user || !sourceDate || !sourceMealData || !sourceDateString) return;

    setCopying(true);

    try {
      // 1. Create or update the target meal
      const { data: targetMeal, error: mealError } = await supabase
        .from('consumed_meals')
        .upsert({
          user_id: user.id,
          date: currentDate,
          meal_type: targetMealType,
          protein_grams: sourceMealData.protein_grams,
          carbs_grams: sourceMealData.carbs_grams,
          fat_grams: sourceMealData.fat_grams,
          notes: sourceMealData.notes,
        }, {
          onConflict: 'user_id,date,meal_type',
        })
        .select()
        .single();

      if (mealError) throw mealError;

      // 2. Fetch source meal food items
      const { data: sourceItems, error: itemsError } = await supabase
        .from('meal_food_items')
        .select('*')
        .eq('consumed_meal_id', sourceMealData.id);

      if (itemsError) throw itemsError;

      // 3. If there are food items, copy them to the target meal
      if (sourceItems && sourceItems.length > 0) {
        // First, delete any existing items in the target meal
        await supabase
          .from('meal_food_items')
          .delete()
          .eq('consumed_meal_id', targetMeal.id);

        // Then insert the copied items
        const newItems = sourceItems.map(item => ({
          consumed_meal_id: targetMeal.id,
          food_id: item.food_id,
          food_name: item.food_name,
          quantity: item.quantity,
          serving_size: item.serving_size,
          protein_grams: item.protein_grams,
          carbs_grams: item.carbs_grams,
          fat_grams: item.fat_grams,
          calories: item.calories,
        }));

        const { error: insertError } = await supabase
          .from('meal_food_items')
          .insert(newItems);

        if (insertError) throw insertError;
      }

      const sourceMealLabel = mealLabels[sourceMealType].label;
      toast.success(`${sourceMealLabel} de ${format(sourceDate, "dd/MM", { locale: ptBR })} copiado com sucesso!`);
      onCopyComplete?.();
      onOpenChange(false);
      setSourceDate(undefined);
      setSourceMealData(null);
    } catch (error) {
      console.error('Error copying meal:', error);
      toast.error('Erro ao copiar refeição');
    } finally {
      setCopying(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSourceDate(undefined);
      setCalendarOpen(false);
      setSourceMealType(targetMealType);
      setSourceMealData(null);
    }
    onOpenChange(newOpen);
  };

  const currentDateObj = new Date(currentDate + 'T12:00:00');

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            <Copy className="w-5 h-5 text-primary" />
            Copiar Refeição de Outro Dia
          </DialogTitle>
          <DialogDescription>
            Importe uma refeição de outra data para o {mealLabel} de hoje.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Target info */}
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm">
            <p className="text-muted-foreground text-xs">Copiar para:</p>
            <p className="font-medium">
              {format(currentDateObj, "EEEE, dd 'de' MMMM", { locale: ptBR })}
            </p>
            <p className="text-primary font-medium">{mealLabel}</p>
          </div>

          {/* Source date picker */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Buscar de qual data?</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !sourceDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {sourceDate ? (
                    format(sourceDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
                  ) : (
                    <span>Selecione a data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={sourceDate}
                  onSelect={(date) => {
                    setSourceDate(date);
                    setCalendarOpen(false);
                  }}
                  disabled={(date) => {
                    // Disable future dates and current date if same meal type
                    const today = new Date();
                    today.setHours(23, 59, 59, 999);
                    if (date > today) return true;
                    
                    // Disable current date if same meal type
                    if (sourceMealType === targetMealType) {
                      return date.toDateString() === currentDateObj.toDateString();
                    }
                    return false;
                  }}
                  locale={ptBR}
                  initialFocus
                  className={cn('p-3 pointer-events-auto')}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Source meal type selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Refeição de origem:</label>
            <Select value={sourceMealType} onValueChange={(v) => setSourceMealType(v as MealType)}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(() => {
                    const { label, icon: Icon } = mealLabels[sourceMealType];
                    return (
                      <span className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        {label}
                      </span>
                    );
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availableMealTypes.map((type) => {
                  const { label, icon: Icon } = mealLabels[type];
                  return (
                    <SelectItem key={type} value={type}>
                      <span className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        {label}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Source meal preview */}
          {sourceDate && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Dados encontrados:</label>
              {loading ? (
                <div className="p-3 rounded-lg bg-muted/50">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : sourceMealData ? (
                <div className="p-3 rounded-lg bg-muted/50 text-sm">
                  <div className="flex gap-3 text-muted-foreground">
                    <span className="text-protein font-medium">{sourceMealData.protein_grams.toFixed(0)}g P</span>
                    <span className="text-carbs font-medium">{sourceMealData.carbs_grams.toFixed(0)}g C</span>
                    <span className="text-fat font-medium">{sourceMealData.fat_grams.toFixed(0)}g G</span>
                  </div>
                  {sourceMealData.itemsCount > 0 && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Package className="w-3 h-3" />
                      {sourceMealData.itemsCount} alimento{sourceMealData.itemsCount !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              ) : !isSameTarget ? (
                <div className="p-3 rounded-lg bg-muted/50 text-sm text-muted-foreground text-center">
                  Nenhum registro encontrado nesta data
                </div>
              ) : null}
            </div>
          )}

          {/* Warning when copying will overwrite */}
          {canCopy && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-sm">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
              <p className="text-warning-foreground">
                Substituirá os alimentos existentes no {mealLabel} de hoje.
              </p>
            </div>
          )}

          {/* Error when same target */}
          {isSameTarget && sourceDate && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-destructive">
                Selecione uma refeição ou data diferente da destino.
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={copying}>
            Cancelar
          </Button>
          <Button 
            onClick={handleCopy} 
            disabled={!canCopy || copying}
            className="gradient-primary"
          >
            {copying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Copiando...
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copiar Refeição
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
