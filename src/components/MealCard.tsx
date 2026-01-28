import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MealType, ConsumedMeal } from '@/hooks/useConsumedMeals';
import { useMealItems } from '@/hooks/useMealItems';
import { Food } from '@/hooks/useFoods';
import { FoodSearchDialog } from './FoodSearchDialog';
import { MealFoodsList } from './MealFoodsList';
import { CopyMealDialog } from './CopyMealDialog';
import { Check, Pencil, Plus, Utensils, Coffee, Apple, Moon, Dumbbell, Cookie, UtensilsCrossed, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { calculateCalories } from '@/utils/nutrition';
interface MealCardProps {
  mealType: MealType;
  consumed?: ConsumedMeal;
  planned: { protein: number; carbs: number; fat: number };
  onSave: (macros: { protein: number; carbs: number; fat: number }) => void;
  onEnsureMeal: () => Promise<ConsumedMeal | null>;
  supperEnabled?: boolean;
  date: string;
  onRefetchMeals?: () => void;
}

const mealLabels: Record<MealType, { label: string; icon: React.ElementType }> = {
  post_workout: { label: 'Pós-Treino', icon: Dumbbell },
  breakfast: { label: 'Café da Manhã', icon: Coffee },
  lunch: { label: 'Almoço', icon: Utensils },
  snack: { label: 'Lanche', icon: Apple },
  dinner: { label: 'Jantar', icon: Moon },
  supper: { label: 'Ceia', icon: Cookie },
};

export function MealCard({ mealType, consumed, planned, onSave, onEnsureMeal, supperEnabled = false, date, onRefetchMeals }: MealCardProps) {
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [foodSearchOpen, setFoodSearchOpen] = useState(false);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [protein, setProtein] = useState(consumed?.protein_grams.toString() || '0');
  const [carbs, setCarbs] = useState(consumed?.carbs_grams.toString() || '0');
  const [fat, setFat] = useState(consumed?.fat_grams.toString() || '0');

  const { label, icon: Icon } = mealLabels[mealType];
  
  // Use meal items hook - it will automatically refetch when consumed?.id changes
  const { items, totals, addItem, removeItem, updateItemGrams, refetch } = useMealItems(consumed?.id || null);
  
  // Determine if we have data from items or manual entry
  const hasItems = items.length > 0;
  const hasManualData = consumed && (consumed.protein_grams > 0 || consumed.carbs_grams > 0 || consumed.fat_grams > 0);
  const hasData = hasItems || hasManualData;

  // Sync consumed meal totals with items when items change
  useEffect(() => {
    if (hasItems && consumed) {
      // If we have items, update the consumed meal with totals
      const newTotals = {
        protein: Math.round(totals.protein * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10,
        fat: Math.round(totals.fat * 10) / 10,
      };
      
      // Only update if totals differ significantly
      const diffProtein = Math.abs(newTotals.protein - (consumed.protein_grams || 0));
      const diffCarbs = Math.abs(newTotals.carbs - (consumed.carbs_grams || 0));
      const diffFat = Math.abs(newTotals.fat - (consumed.fat_grams || 0));
      
      if (diffProtein > 0.1 || diffCarbs > 0.1 || diffFat > 0.1) {
        onSave(newTotals);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totals.protein, totals.carbs, totals.fat, totals.calories, hasItems, consumed?.id]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
    });
    setManualDialogOpen(false);
  };

  const handleAddFood = async (food: Food, quantity: number): Promise<void> => {
    // Ensure we have a consumed meal record with a real database ID
    let mealId = consumed?.id;
    
    if (!mealId || mealId.startsWith('temp_')) {
      const ensuredMeal = await onEnsureMeal();
      if (!ensuredMeal) {
        // Error toast already shown by ensureMeal
        return;
      }
      mealId = ensuredMeal.id;
    }
    
    // Now add the food item using the guaranteed real meal ID
    const result = await addItem(food, quantity, mealId);
    if (result) {
      toast.success(`${food.name} adicionado!`);
      // Refetch items to ensure we have the latest data
      refetch();
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    await removeItem(itemId);
  };

  const getStatus = (consumed: number, planned: number) => {
    if (planned === 0) return 'neutral';
    const ratio = consumed / planned;
    if (ratio >= 0.9 && ratio <= 1.1) return 'ok';
    if (ratio >= 0.7 && ratio <= 1.3) return 'warning';
    return 'off';
  };

  // Use items totals if we have items, otherwise use consumed values
  const displayTotals = hasItems ? totals : {
    protein: consumed?.protein_grams || 0,
    carbs: consumed?.carbs_grams || 0,
    fat: consumed?.fat_grams || 0,
    calories: calculateCalories(
      consumed?.protein_grams || 0,
      consumed?.carbs_grams || 0,
      consumed?.fat_grams || 0
    ),
  };

  const proteinStatus = getStatus(displayTotals.protein, planned.protein);
  const carbsStatus = getStatus(displayTotals.carbs, planned.carbs);
  const fatStatus = getStatus(displayTotals.fat, planned.fat);

  const plannedCalories = calculateCalories(planned.protein, planned.carbs, planned.fat);

  return (
    <Card className={cn(
      'transition-all duration-200 hover:shadow-md',
      hasData && 'border-l-4 border-l-primary'
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <div className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center',
              hasData ? 'gradient-primary' : 'bg-muted'
            )}>
              <Icon className={cn('w-4 h-4', hasData ? 'text-white' : 'text-muted-foreground')} />
            </div>
            {label}
          </CardTitle>
          
          <div className="flex gap-1">
            {/* Add Food Button */}
            <Button 
              variant={hasData ? 'outline' : 'default'} 
              size="sm" 
              className={!hasData ? 'gradient-primary' : ''}
              onClick={() => setFoodSearchOpen(true)}
            >
              <Plus className="w-4 h-4" />
              <span className="ml-1 hidden sm:inline">Alimento</span>
            </Button>

            {/* Copy Meal Button - always visible */}
            <Button 
              variant="ghost" 
              size="sm" 
              title="Copiar refeição de outro dia"
              onClick={() => setCopyDialogOpen(true)}
            >
              <Copy className="w-4 h-4" />
            </Button>
            
            {/* Manual Entry Dialog */}
            <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" title="Registro rápido manual">
                  <UtensilsCrossed className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="font-display text-2xl">{label} - Registro Rápido</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="manual" className="mt-4">
                  <TabsList className="grid w-full grid-cols-1">
                    <TabsTrigger value="manual">Entrada Manual</TabsTrigger>
                  </TabsList>
                  <TabsContent value="manual">
                    <form onSubmit={handleManualSubmit} className="space-y-4 mt-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label className="text-protein">Proteína (g)</Label>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={protein}
                            onChange={(e) => setProtein(e.target.value)}
                            className="border-protein/30 focus:border-protein"
                          />
                          <p className="text-xs text-muted-foreground">Meta: {planned.protein.toFixed(0)}g</p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-carbs">Carboidratos (g)</Label>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={carbs}
                            onChange={(e) => setCarbs(e.target.value)}
                            className="border-carbs/30 focus:border-carbs"
                          />
                          <p className="text-xs text-muted-foreground">Meta: {planned.carbs.toFixed(0)}g</p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-fat">Gorduras (g)</Label>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={fat}
                            onChange={(e) => setFat(e.target.value)}
                            className="border-fat/30 focus:border-fat"
                          />
                          <p className="text-xs text-muted-foreground">Meta: {planned.fat.toFixed(0)}g</p>
                        </div>
                      </div>
                      <Button type="submit" className="w-full gradient-primary">
                        <Check className="w-4 h-4 mr-2" />
                        Salvar
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {hasItems ? (
          <MealFoodsList
            items={items}
            totals={totals}
            plannedMacros={{
              protein: planned.protein,
              carbs: planned.carbs,
              fat: planned.fat,
              calories: plannedCalories,
            }}
            onRemoveItem={handleRemoveItem}
            onUpdateGrams={updateItemGrams}
            compact
          />
        ) : hasManualData ? (
          <div className="grid grid-cols-3 gap-3">
            <MacroMini label="P" value={consumed!.protein_grams} target={planned.protein} status={proteinStatus} />
            <MacroMini label="C" value={consumed!.carbs_grams} target={planned.carbs} status={carbsStatus} />
            <MacroMini label="G" value={consumed!.fat_grams} target={planned.fat} status={fatStatus} />
          </div>
        ) : (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">Nenhum registro</p>
            <p className="text-xs mt-1">
              Meta: {planned.protein.toFixed(0)}P / {planned.carbs.toFixed(0)}C / {planned.fat.toFixed(0)}G
            </p>
          </div>
        )}
      </CardContent>

      {/* Food Search Dialog */}
      <FoodSearchDialog
        open={foodSearchOpen}
        onOpenChange={setFoodSearchOpen}
        onSelectFood={handleAddFood}
        mealLabel={label}
      />

      {/* Copy Meal Dialog */}
      <CopyMealDialog
        open={copyDialogOpen}
        onOpenChange={setCopyDialogOpen}
        currentDate={date}
        targetMealType={mealType}
        mealLabel={label}
        supperEnabled={supperEnabled}
        onCopyComplete={() => {
          onRefetchMeals?.(); // Refetch consumed meals - useMealItems reage automaticamente ao novo consumed.id
        }}
      />
    </Card>
  );
}

function MacroMini({ label, value, target, status }: { 
  label: string; 
  value: number; 
  target: number; 
  status: 'ok' | 'warning' | 'off' | 'neutral';
}) {
  const statusColors = {
    ok: 'bg-success/20 text-success',
    warning: 'bg-warning/20 text-warning',
    off: 'bg-destructive/20 text-destructive',
    neutral: 'bg-muted text-muted-foreground',
  };

  return (
    <div className={cn('rounded-lg p-2 text-center', statusColors[status])}>
      <p className="text-xs font-medium opacity-70">{label}</p>
      <p className="font-semibold">{value.toFixed(0)}g</p>
      <p className="text-xs opacity-60">/{target.toFixed(0)}g</p>
    </div>
  );
}
