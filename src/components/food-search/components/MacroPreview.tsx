import { calcPercentVD } from '@/hooks/useFoods';
import { CalculatedMacros } from '../utils/macroCalculations';

interface MacroPreviewProps {
  macros: CalculatedMacros;
}

export function MacroPreview({ macros }: MacroPreviewProps) {
  return (
    <div className="p-4 rounded-lg bg-muted space-y-3">
      <p className="text-sm font-medium">Valores nutricionais:</p>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="flex justify-between">
          <span>Calorias:</span>
          <span className="font-medium">{macros.calories} kcal</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>%VD:</span>
          <span>{calcPercentVD(macros.calories, 'calories')}%</span>
        </div>
        <div className="flex justify-between">
          <span>Proteínas:</span>
          <span className="font-medium">{macros.protein}g</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>%VD:</span>
          <span>{calcPercentVD(macros.protein, 'protein')}%</span>
        </div>
        <div className="flex justify-between">
          <span>Carboidratos:</span>
          <span className="font-medium">{macros.carbs}g</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>%VD:</span>
          <span>{calcPercentVD(macros.carbs, 'carbs')}%</span>
        </div>
        <div className="flex justify-between">
          <span>Gorduras:</span>
          <span className="font-medium">{macros.fat}g</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>%VD:</span>
          <span>{calcPercentVD(macros.fat, 'fat')}%</span>
        </div>
      </div>
    </div>
  );
}
