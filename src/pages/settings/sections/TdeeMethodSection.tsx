import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Zap, Utensils, Calculator, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';
import { ACTIVITY_LEVELS } from '@/components/TDEECalculator';
import { CALORIES_PER_KG_FAT } from '@/utils/nutrition';

interface TdeeMethodSectionProps {
  config: UserConfiguration | null;
  goal: Phase;
  deficitSliderValue: number;
  onDeficitSliderChange: (value: number) => void;
  updateConfig: (updates: Partial<UserConfiguration>) => Promise<{ success: boolean; error?: string }>;
  updateDeficitPercentage: (percentage: number) => Promise<void>;
}

export function TdeeMethodSection({
  config,
  goal,
  deficitSliderValue,
  onDeficitSliderChange,
  updateConfig,
  updateDeficitPercentage,
}: TdeeMethodSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Zap className="w-5 h-5 text-accent" />
          Método de Cálculo Calórico
        </CardTitle>
        <CardDescription>
          Escolha como suas metas calóricas são calculadas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            onClick={() => config && updateConfig({ use_tdee_based_targets: false })}
            className={cn(
              'p-4 rounded-xl border-2 text-left transition-all',
              !config?.use_tdee_based_targets
                ? 'border-primary bg-primary/10'
                : 'border-muted hover:border-primary/50'
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <Utensils className="w-5 h-5" />
              <span className="font-display text-lg">Por Macros (g/kg)</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Calorias calculadas a partir dos macros definidos por kg de peso corporal
            </p>
          </button>
          <button
            onClick={() => {
              if (config?.tdee) {
                updateConfig({ use_tdee_based_targets: true });
              }
            }}
            disabled={!config?.tdee}
            className={cn(
              'p-4 rounded-xl border-2 text-left transition-all',
              config?.use_tdee_based_targets
                ? 'border-accent bg-accent/10'
                : 'border-muted hover:border-accent/50',
              !config?.tdee && 'opacity-50 cursor-not-allowed'
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="w-5 h-5" />
              <span className="font-display text-lg">Baseado em TDEE</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {config?.tdee 
                ? 'Déficit/superávit calculado sobre seu gasto energético real'
                : 'Configure seu TDEE na página de Bioimpedância primeiro'
              }
            </p>
          </button>
        </div>

        {config?.use_tdee_based_targets && config?.tdee && (
          <div className="space-y-6">
            {/* TDEE Info */}
            <div className="p-4 rounded-lg bg-muted/50 space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">TDEE Atual:</span>
                  <span className="font-display text-lg ml-2">{config.tdee.toFixed(0)} kcal</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Nível de Atividade:</span>
                  <span className="font-medium ml-2">
                    {ACTIVITY_LEVELS.find(l => l.value === config.activity_level)?.label || config.activity_level}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Fonte BMR:</span>
                  <span className="font-medium ml-2">{config.bmr_source || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Déficit/Superávit:</span>
                  <span className="font-medium ml-2">
                    {config.deficit_percentage > 0 
                      ? `-${(config.deficit_percentage * 100).toFixed(0)}%` 
                      : config.deficit_percentage < 0 
                      ? `+${Math.abs(config.deficit_percentage * 100).toFixed(0)}%`
                      : '0%'
                    }
                  </span>
                </div>
              </div>
              <Link to="/bioimpedance">
                <Button variant="outline" size="sm" className="mt-2">
                  <Calculator className="w-4 h-4 mr-2" />
                  Recalcular TDEE
                </Button>
              </Link>
            </div>

            {/* Deficit/Surplus Slider */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">
                  {goal === 'GANHO' ? 'Superávit Calórico' : 'Déficit Calórico'}
                </Label>
                <span className="text-sm text-muted-foreground">
                  Sugestão: {goal === 'CUT' ? '20%' : goal === 'GANHO' ? '10%' : '0%'}
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-display">
                    {goal === 'GANHO' ? '+' : '-'}{deficitSliderValue}%
                  </span>
                  <div className="flex gap-2">
                    {goal === 'CUT' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(15)}
                          className={cn(deficitSliderValue === 15 && 'border-primary')}
                        >
                          -15%
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(20)}
                          className={cn(deficitSliderValue === 20 && 'border-primary')}
                        >
                          -20%
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(25)}
                          className={cn(deficitSliderValue === 25 && 'border-primary')}
                        >
                          -25%
                        </Button>
                      </>
                    )}
                    {goal === 'MANTER' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(5)}
                          className={cn(deficitSliderValue === 5 && 'border-primary')}
                        >
                          ±5%
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(0)}
                          className={cn(deficitSliderValue === 0 && 'border-primary')}
                        >
                          0%
                        </Button>
                      </>
                    )}
                    {goal === 'GANHO' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(10)}
                          className={cn(deficitSliderValue === 10 && 'border-primary')}
                        >
                          +10%
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => onDeficitSliderChange(15)}
                          className={cn(deficitSliderValue === 15 && 'border-primary')}
                        >
                          +15%
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                
                <Slider
                  value={[deficitSliderValue]}
                  onValueChange={(value) => onDeficitSliderChange(value[0])}
                  min={goal === 'MANTER' ? 0 : 5}
                  max={goal === 'GANHO' ? 20 : 30}
                  step={1}
                  className="py-4"
                />
                
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{goal === 'GANHO' ? '+5%' : goal === 'MANTER' ? '0%' : '-5%'}</span>
                  <span>{goal === 'GANHO' ? '+20%' : goal === 'MANTER' ? '10%' : '-30%'}</span>
                </div>
              </div>

              {/* Calculated values */}
              <div className="p-4 rounded-lg bg-muted space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">TDEE</span>
                  <span className="font-medium">{config.tdee.toFixed(0)} kcal</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    {goal === 'GANHO' ? 'Superávit' : 'Déficit'}
                  </span>
                  <span className={cn(
                    "font-medium",
                    goal === 'GANHO' ? 'text-green-500' : 'text-orange-500'
                  )}>
                    {goal === 'GANHO' ? '+' : '-'}{(config.tdee * deficitSliderValue / 100).toFixed(0)} kcal
                  </span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between items-center">
                  <span className="font-medium">Meta Diária</span>
                  <span className="font-display text-xl text-primary">
                    {goal === 'GANHO' 
                      ? (config.tdee * (1 + deficitSliderValue / 100)).toFixed(0)
                      : (config.tdee * (1 - deficitSliderValue / 100)).toFixed(0)
                    } kcal
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Estimativa semanal</span>
                  <span className={cn(
                    "font-medium",
                    goal === 'GANHO' ? 'text-green-500' : 'text-orange-500'
                  )}>
                    {goal === 'GANHO' ? '+' : '-'}{((config.tdee * deficitSliderValue / 100 * 7) / CALORIES_PER_KG_FAT).toFixed(2)} kg
                  </span>
                </div>
              </div>

              {deficitSliderValue > 25 && goal === 'CUT' && (
                <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-orange-600 dark:text-orange-400">
                    Déficits acima de 25% podem causar perda muscular e fadiga excessiva
                  </p>
                </div>
              )}

              <Button
                onClick={async () => {
                  const actualPercentage = goal === 'GANHO' 
                    ? -deficitSliderValue / 100 
                    : deficitSliderValue / 100;
                  await updateDeficitPercentage(actualPercentage);
                  toast.success('Déficit atualizado com sucesso!');
                }}
                variant="outline"
                className="w-full"
                disabled={
                  (goal === 'GANHO' && config.deficit_percentage === -deficitSliderValue / 100) ||
                  (goal !== 'GANHO' && config.deficit_percentage === deficitSliderValue / 100)
                }
              >
                Aplicar Alteração
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
