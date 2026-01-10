import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { MealType, ConsumedMeal } from '@/hooks/useConsumedMeals';
import { Check, Pencil, Plus, Utensils, Coffee, Apple, Moon, Dumbbell, Cookie } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MealCardProps {
  mealType: MealType;
  consumed?: ConsumedMeal;
  planned: { protein: number; carbs: number; fat: number };
  onSave: (macros: { protein: number; carbs: number; fat: number }) => void;
}

const mealLabels: Record<MealType, { label: string; icon: React.ElementType }> = {
  post_workout: { label: 'Pós-Treino', icon: Dumbbell },
  breakfast: { label: 'Café da Manhã', icon: Coffee },
  lunch: { label: 'Almoço', icon: Utensils },
  snack: { label: 'Lanche', icon: Apple },
  dinner: { label: 'Jantar', icon: Moon },
  supper: { label: 'Ceia', icon: Cookie },
};

export function MealCard({ mealType, consumed, planned, onSave }: MealCardProps) {
  const [open, setOpen] = useState(false);
  const [protein, setProtein] = useState(consumed?.protein_grams.toString() || '0');
  const [carbs, setCarbs] = useState(consumed?.carbs_grams.toString() || '0');
  const [fat, setFat] = useState(consumed?.fat_grams.toString() || '0');

  const { label, icon: Icon } = mealLabels[mealType];
  const hasData = consumed && (consumed.protein_grams > 0 || consumed.carbs_grams > 0 || consumed.fat_grams > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
    });
    setOpen(false);
  };

  const getStatus = (consumed: number, planned: number) => {
    if (planned === 0) return 'neutral';
    const ratio = consumed / planned;
    if (ratio >= 0.9 && ratio <= 1.1) return 'ok';
    if (ratio >= 0.7 && ratio <= 1.3) return 'warning';
    return 'off';
  };

  const proteinStatus = getStatus(consumed?.protein_grams || 0, planned.protein);
  const carbsStatus = getStatus(consumed?.carbs_grams || 0, planned.carbs);
  const fatStatus = getStatus(consumed?.fat_grams || 0, planned.fat);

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
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant={hasData ? 'outline' : 'default'} size="sm" className={!hasData ? 'gradient-primary' : ''}>
                {hasData ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span className="ml-1 hidden sm:inline">{hasData ? 'Editar' : 'Registrar'}</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{label}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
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
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      
      <CardContent>
        {hasData ? (
          <div className="grid grid-cols-3 gap-3">
            <MacroMini label="P" value={consumed.protein_grams} target={planned.protein} status={proteinStatus} />
            <MacroMini label="C" value={consumed.carbs_grams} target={planned.carbs} status={carbsStatus} />
            <MacroMini label="G" value={consumed.fat_grams} target={planned.fat} status={fatStatus} />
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
