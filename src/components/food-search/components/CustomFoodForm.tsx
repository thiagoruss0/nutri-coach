import { Loader2, Plus, X, Utensils, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

interface CustomFoodData {
  name: string;
  serving_size: number;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams?: number;
  sodium_mg?: number;
}

interface CustomFoodFormProps {
  customFood: CustomFoodData;
  isAdding: boolean;
  isFromScan?: boolean;
  onUpdate: (updates: Partial<CustomFoodData>) => void;
  onCancel: () => void;
  onCreate: () => void;
}

export function CustomFoodForm({
  customFood,
  isAdding,
  isFromScan = false,
  onUpdate,
  onCancel,
  onCreate,
}: CustomFoodFormProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Utensils className="h-5 w-5 text-primary" />
          <p className="font-medium">
            {isFromScan ? 'Revisar Dados Extraídos' : 'Criar Alimento Personalizado'}
          </p>
          {isFromScan && (
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3" />
              IA
            </Badge>
          )}
        </div>
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onCancel}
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
            onChange={(e) => onUpdate({ name: e.target.value })}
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
            onChange={(e) => onUpdate({ serving_size: parseInt(e.target.value) || 0 })}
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
              onChange={(e) => onUpdate({ calories: parseInt(e.target.value) || 0 })}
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
              onChange={(e) => onUpdate({ protein_grams: parseFloat(e.target.value) || 0 })}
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
              onChange={(e) => onUpdate({ carbs_grams: parseFloat(e.target.value) || 0 })}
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
              onChange={(e) => onUpdate({ fat_grams: parseFloat(e.target.value) || 0 })}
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
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          className="flex-1"
          onClick={onCreate}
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
  );
}
