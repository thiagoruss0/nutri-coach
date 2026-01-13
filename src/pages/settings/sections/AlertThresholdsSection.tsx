import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Bell } from 'lucide-react';

interface AlertThresholdsSectionProps {
  thresholdCarbsLow: string;
  thresholdProteinLow: string;
  thresholdCaloriesLow: string;
  thresholdCaloriesHigh: string;
  onThresholdCarbsLowChange: (value: string) => void;
  onThresholdProteinLowChange: (value: string) => void;
  onThresholdCaloriesLowChange: (value: string) => void;
  onThresholdCaloriesHighChange: (value: string) => void;
}

export function AlertThresholdsSection({
  thresholdCarbsLow,
  thresholdProteinLow,
  thresholdCaloriesLow,
  thresholdCaloriesHigh,
  onThresholdCarbsLowChange,
  onThresholdProteinLowChange,
  onThresholdCaloriesLowChange,
  onThresholdCaloriesHighChange,
}: AlertThresholdsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Bell className="w-5 h-5 text-warning" />
          Tolerâncias para Alertas
        </CardTitle>
        <CardDescription>
          Configure os limites para disparo de alertas (valores em % do planejado)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label className="text-carbs">Carbo Baixo</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={thresholdCarbsLow}
                onChange={(e) => onThresholdCarbsLowChange(e.target.value)}
              />
              <span className="text-sm text-muted-foreground">
                ({((parseFloat(thresholdCarbsLow) || 0) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-protein">Proteína Baixa</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={thresholdProteinLow}
                onChange={(e) => onThresholdProteinLowChange(e.target.value)}
              />
              <span className="text-sm text-muted-foreground">
                ({((parseFloat(thresholdProteinLow) || 0) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Calorias Baixas</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={thresholdCaloriesLow}
                onChange={(e) => onThresholdCaloriesLowChange(e.target.value)}
              />
              <span className="text-sm text-muted-foreground">
                ({((parseFloat(thresholdCaloriesLow) || 0) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Calorias Altas</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="0.01"
                min="1"
                max="2"
                value={thresholdCaloriesHigh}
                onChange={(e) => onThresholdCaloriesHighChange(e.target.value)}
              />
              <span className="text-sm text-muted-foreground">
                ({((parseFloat(thresholdCaloriesHigh) || 0) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
