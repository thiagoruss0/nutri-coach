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
import { CalendarIcon, Copy, Loader2, AlertTriangle, Coffee, Utensils, Apple, Moon, Dumbbell, Cookie } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MealType, ConsumedMeal } from '@/hooks/useConsumedMeals';
import { toast } from 'sonner';

interface CopyMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceMeal: ConsumedMeal;
  mealType: MealType;
  mealLabel: string;
  supperEnabled?: boolean;
}

const mealLabels: Record<MealType, { label: string; icon: React.ElementType }> = {
  post_workout: { label: 'Pós-Treino', icon: Dumbbell },
  breakfast: { label: 'Café da Manhã', icon: Coffee },
  lunch: { label: 'Almoço', icon: Utensils },
  snack: { label: 'Lanche', icon: Apple },
  dinner: { label: 'Jantar', icon: Moon },
  supper: { label: 'Ceia', icon: Cookie },
};

export function CopyMealDialog({
  open,
  onOpenChange,
  sourceMeal,
  mealType,
  mealLabel,
  supperEnabled = false,
}: CopyMealDialogProps) {
  const { user } = useAuth();
  const [targetMealType, setTargetMealType] = useState<MealType>(mealType);
  const [targetDate, setTargetDate] = useState<Date | undefined>(undefined);
  const [copying, setCopying] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Reset target meal type when dialog opens with different source
  useEffect(() => {
    if (open) {
      setTargetMealType(mealType);
    }
  }, [open, mealType]);

  // Available meal types based on supper setting
  const availableMealTypes = useMemo(() => {
    const allTypes: MealType[] = ['post_workout', 'breakfast', 'lunch', 'snack', 'dinner'];
    if (supperEnabled) {
      allTypes.push('supper');
    }
    return allTypes;
  }, [supperEnabled]);

  // Check if current selection is valid
  const targetDateString = targetDate ? format(targetDate, 'yyyy-MM-dd') : null;
  const isSameTarget = targetDateString === sourceMeal.date && targetMealType === mealType;
  const canCopy = targetDate && !isSameTarget;

  // Check if same day but different meal (valid scenario)
  const isSameDayDifferentMeal = targetDateString === sourceMeal.date && targetMealType !== mealType;

  const handleCopy = async () => {
    if (!user || !targetDate || !targetDateString) return;

    if (isSameTarget) {
      toast.error('Selecione uma data ou refeição diferente');
      return;
    }

    setCopying(true);

    try {
      // 1. Create or update the target meal
      const { data: targetMeal, error: mealError } = await supabase
        .from('consumed_meals')
        .upsert({
          user_id: user.id,
          date: targetDateString,
          meal_type: targetMealType,
          protein_grams: sourceMeal.protein_grams,
          carbs_grams: sourceMeal.carbs_grams,
          fat_grams: sourceMeal.fat_grams,
          notes: sourceMeal.notes,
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
        .eq('consumed_meal_id', sourceMeal.id);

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

      const targetMealLabel = mealLabels[targetMealType].label;
      toast.success(`${mealLabel} copiado para ${targetMealLabel} de ${format(targetDate, "dd 'de' MMMM", { locale: ptBR })}`);
      onOpenChange(false);
      setTargetDate(undefined);
    } catch (error) {
      console.error('Error copying meal:', error);
      toast.error('Erro ao copiar refeição');
    } finally {
      setCopying(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setTargetDate(undefined);
      setCalendarOpen(false);
      setTargetMealType(mealType);
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            <Copy className="w-5 h-5 text-primary" />
            Copiar {mealLabel}
          </DialogTitle>
          <DialogDescription>
            Escolha a refeição e data destino para copiar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Source info */}
          <div className="p-3 rounded-lg bg-muted/50 text-sm">
            <p className="text-muted-foreground">Copiando de:</p>
            <p className="font-medium">
              {format(new Date(sourceMeal.date + 'T12:00:00'), "EEEE, dd 'de' MMMM", { locale: ptBR })}
            </p>
            <p className="text-muted-foreground text-xs mt-0.5">{mealLabel}</p>
            <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
              <span className="text-protein">{sourceMeal.protein_grams.toFixed(0)}g P</span>
              <span className="text-carbs">{sourceMeal.carbs_grams.toFixed(0)}g C</span>
              <span className="text-fat">{sourceMeal.fat_grams.toFixed(0)}g G</span>
            </div>
          </div>

          {/* Target meal type selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Refeição destino:</label>
            <Select value={targetMealType} onValueChange={(v) => setTargetMealType(v as MealType)}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(() => {
                    const { label, icon: Icon } = mealLabels[targetMealType];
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

          {/* Target date picker */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Data destino:</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !targetDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {targetDate ? (
                    format(targetDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
                  ) : (
                    <span>Selecione a data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={targetDate}
                  onSelect={(date) => {
                    setTargetDate(date);
                    setCalendarOpen(false);
                  }}
                  disabled={(date) => {
                    // Only disable the source date if targeting the same meal type
                    if (targetMealType === mealType) {
                      const sourceDate = new Date(sourceMeal.date + 'T12:00:00');
                      return date.toDateString() === sourceDate.toDateString();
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

          {/* Warning when copying will overwrite */}
          {targetDate && !isSameTarget && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-sm">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
              <p className="text-warning-foreground">
                {isSameDayDifferentMeal ? (
                  <>Substituirá os alimentos existentes no <strong>{mealLabels[targetMealType].label}</strong> de hoje.</>
                ) : (
                  <>Substituirá os alimentos existentes no <strong>{mealLabels[targetMealType].label}</strong> de {format(targetDate, "dd 'de' MMMM", { locale: ptBR })}.</>
                )}
              </p>
            </div>
          )}

          {/* Error when same target */}
          {isSameTarget && targetDate && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-destructive">
                Selecione uma refeição ou data diferente da origem.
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
