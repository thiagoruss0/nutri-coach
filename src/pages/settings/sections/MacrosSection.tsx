import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Utensils, Activity, AlertTriangle } from 'lucide-react';
import { MacroSlider } from '@/components/MacroSlider';
import { Phase, MACRO_RANGES, UserConfiguration } from '@/hooks/useUserConfiguration';
import { MacroFeasibility } from '../types';
import { safeParseFloat } from '@/lib/utils';
import { calculateMacroCalories } from '@/utils/nutrition';

interface MacrosSectionProps {
  config: UserConfiguration | null;
  goal: Phase;
  weight: string;
  proteinPerKg: string;
  carbsPerKg: string;
  fatPerKg: string;
  calculatedTdeeCarbs: number;
  dailyCalories: number;
  isSyncing: boolean;
  onProteinChange: (value: string) => void;
  onCarbsChange: (value: string) => void;
  onFatChange: (value: string) => void;
  updateConfigDebounced: (updates: Partial<UserConfiguration>) => void;
  macroFeasibility?: MacroFeasibility | null;
}

export function MacrosSection({
  config,
  goal,
  weight,
  proteinPerKg,
  carbsPerKg,
  fatPerKg,
  calculatedTdeeCarbs,
  dailyCalories,
  isSyncing,
  onProteinChange,
  onCarbsChange,
  onFatChange,
  updateConfigDebounced,
  macroFeasibility,
}: MacrosSectionProps) {
  const weightNum = safeParseFloat(weight, 70);

  // Calculate dynamic max values based on feasibility
  const proteinMax = macroFeasibility?.maxProteinPerKg 
    ? Math.min(MACRO_RANGES[goal].protein.max, macroFeasibility.maxProteinPerKg)
    : MACRO_RANGES[goal].protein.max;
  
  const fatPctMax = macroFeasibility?.maxFatPct 
    ? Math.min(MACRO_RANGES[goal].fat_pct.max * 100, macroFeasibility.maxFatPct)
    : MACRO_RANGES[goal].fat_pct.max * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Utensils className="w-5 h-5 text-secondary" />
          Metas de Macros
        </CardTitle>
        <CardDescription>
          {config?.use_tdee_based_targets && config?.tdee 
            ? 'Ajuste proteína e gordura dentro dos ranges científicos. Carboidratos são calculados automaticamente.'
            : 'Configure quantos gramas de cada macro por kg de peso corporal'
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Phase Ranges Info */}
        {config?.use_tdee_based_targets && config?.tdee && (
          <div className="p-4 rounded-lg bg-accent/10 border border-accent/30 space-y-2">
            <div className="flex items-center gap-2 font-medium text-accent">
              <Activity className="w-4 h-4" />
              <span>Ranges da Fase {goal}</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Proteína:</span>
                <span className="ml-1 font-medium">{MACRO_RANGES[goal].protein.min}-{MACRO_RANGES[goal].protein.max} g/kg</span>
              </div>
              <div>
                <span className="text-muted-foreground">Gordura:</span>
                <span className="ml-1 font-medium">{(MACRO_RANGES[goal].fat_pct.min * 100).toFixed(0)}-{(MACRO_RANGES[goal].fat_pct.max * 100).toFixed(0)}% cal</span>
              </div>
              <div>
                <span className="text-muted-foreground">Déficit:</span>
                <span className="ml-1 font-medium">
                  {goal === 'GANHO' 
                    ? `+${Math.abs(MACRO_RANGES[goal].deficit.min * 100).toFixed(0)}-${Math.abs(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                    : goal === 'MANTER'
                    ? `±${(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                    : `${(MACRO_RANGES[goal].deficit.min * 100).toFixed(0)}-${(MACRO_RANGES[goal].deficit.max * 100).toFixed(0)}%`
                  }
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TDEE-based sliders with auto-save */}
        {config?.use_tdee_based_targets && config?.tdee ? (
          <div className="space-y-8">
            {/* Protein Slider */}
            <MacroSlider
              label="Proteína"
              value={Math.min(safeParseFloat(proteinPerKg, MACRO_RANGES[goal].protein.default), proteinMax)}
              onChange={(value) => {
                onProteinChange(value.toFixed(1));
                updateConfigDebounced({ protein_per_kg: value });
              }}
              min={MACRO_RANGES[goal].protein.min}
              max={proteinMax}
              step={0.1}
              unit="g/kg"
              colorClass="protein"
              weight={weightNum}
              dailyCalories={dailyCalories}
              showDailyGrams
              isSaving={isSyncing}
            />

            {/* Fat Percentage Slider */}
            {(() => {
              const currentFatGrams = weightNum * safeParseFloat(fatPerKg, MACRO_RANGES[goal].fat_per_kg.default);
              const currentFatCals = currentFatGrams * 9;
              const currentFatPct = dailyCalories > 0 ? (currentFatCals / dailyCalories) : MACRO_RANGES[goal].fat_pct.default;
              const clampedFatPct = Math.max(MACRO_RANGES[goal].fat_pct.min, Math.min(fatPctMax / 100, currentFatPct)) * 100;
              
              return (
                <MacroSlider
                  label="Gorduras (% das calorias)"
                  value={clampedFatPct}
                  onChange={(value) => {
                    const fatPct = value / 100;
                    const fatCals = dailyCalories * fatPct;
                    const fatGrams = fatCals / 9;
                    const fatPerKgValue = fatGrams / weightNum;
                    const finalFatPerKg = Math.max(MACRO_RANGES[goal].fat_min_per_kg, fatPerKgValue);
                    onFatChange(finalFatPerKg.toFixed(2));
                    updateConfigDebounced({ fat_per_kg: finalFatPerKg });
                  }}
                  min={MACRO_RANGES[goal].fat_pct.min * 100}
                  max={fatPctMax}
                  step={1}
                  unit="%"
                  colorClass="fat"
                  weight={weightNum}
                  dailyCalories={dailyCalories}
                  showDailyGrams
                  showPercentage
                  isSaving={isSyncing}
                />
              );
            })()}

            {/* Carbs - Calculated Automatically */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-carbs font-medium flex items-center gap-2">
                  Carboidratos
                  <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full font-normal">
                    Automático
                  </span>
                </Label>
                <div className="text-right">
                  <span className="font-display text-2xl text-carbs">{calculatedTdeeCarbs.toFixed(0)}</span>
                  <span className="text-sm text-muted-foreground ml-1">g/dia</span>
                </div>
              </div>
              
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Por kg de peso:</span>
                  <span className="font-medium text-carbs">
                    {(calculatedTdeeCarbs / weightNum).toFixed(1)} g/kg
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-muted-foreground">Calorias de carbs:</span>
                  <span className="font-medium">
                    {(calculatedTdeeCarbs * 4).toFixed(0)} kcal ({dailyCalories > 0 ? ((calculatedTdeeCarbs * 4 / dailyCalories) * 100).toFixed(0) : 0}%)
                  </span>
                </div>
              </div>

              {/* Warning if carbs are below minimum */}
              {macroFeasibility && !macroFeasibility.valid && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-destructive">Configuração inválida</p>
                    <p className="text-muted-foreground">
                      {macroFeasibility.message}. Os sliders foram limitados para garantir o mínimo de carbs.
                      {macroFeasibility.maxProteinPerKg && (
                        <span className="block mt-1">
                          Proteína máx: {macroFeasibility.maxProteinPerKg.toFixed(1)}g/kg | 
                          Gordura máx: {macroFeasibility.maxFatPct?.toFixed(0)}%
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* MacroSlider inputs when TDEE is not active */
          <div className="space-y-8">
            {/* Info box with phase ranges */}
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-sm font-medium mb-2">Ranges recomendados para {goal}</p>
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground">Proteína:</span>
                  <span className="ml-1 font-medium text-protein">
                    {MACRO_RANGES[goal].protein.min}-{MACRO_RANGES[goal].protein.max} g/kg
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Carbs:</span>
                  <span className="ml-1 font-medium text-carbs">
                    {MACRO_RANGES[goal].carbs_per_kg.min}-{MACRO_RANGES[goal].carbs_per_kg.max} g/kg
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Gordura:</span>
                  <span className="ml-1 font-medium text-fat">
                    {MACRO_RANGES[goal].fat_per_kg.min}-{MACRO_RANGES[goal].fat_per_kg.max} g/kg
                  </span>
                </div>
              </div>
            </div>

            <MacroSlider
              label="Proteína"
              value={safeParseFloat(proteinPerKg, MACRO_RANGES[goal].protein.default)}
              onChange={(value) => {
                onProteinChange(value.toFixed(1));
                updateConfigDebounced({ protein_per_kg: value });
              }}
              min={MACRO_RANGES[goal].protein.min}
              max={MACRO_RANGES[goal].protein.max}
              step={0.1}
              unit="g/kg"
              colorClass="protein"
              weight={weightNum}
              dailyCalories={dailyCalories}
              showDailyGrams
              isSaving={isSyncing}
            />

            <MacroSlider
              label="Carboidratos"
              value={safeParseFloat(carbsPerKg, MACRO_RANGES[goal].carbs_per_kg.default)}
              onChange={(value) => {
                onCarbsChange(value.toFixed(1));
                updateConfigDebounced({ carbs_per_kg: value });
              }}
              min={MACRO_RANGES[goal].carbs_per_kg.min}
              max={MACRO_RANGES[goal].carbs_per_kg.max}
              step={0.1}
              unit="g/kg"
              colorClass="carbs"
              weight={weightNum}
              dailyCalories={dailyCalories}
              showDailyGrams
              isSaving={isSyncing}
            />

            <MacroSlider
              label="Gordura"
              value={safeParseFloat(fatPerKg, MACRO_RANGES[goal].fat_per_kg.default)}
              onChange={(value) => {
                onFatChange(value.toFixed(2));
                updateConfigDebounced({ fat_per_kg: value });
              }}
              min={MACRO_RANGES[goal].fat_per_kg.min}
              max={MACRO_RANGES[goal].fat_per_kg.max}
              step={0.05}
              unit="g/kg"
              colorClass="fat"
              weight={weightNum}
              dailyCalories={dailyCalories}
              showDailyGrams
              isSaving={isSyncing}
            />

            {/* Calories Summary */}
            <div className="p-4 rounded-lg bg-muted/50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total Calorias Diárias</span>
                <span className="font-display text-2xl text-primary">{dailyCalories.toFixed(0)} kcal</span>
              </div>
              {config?.tdee && (
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>TDEE (referência):</span>
                  <span>{config.tdee.toFixed(0)} kcal</span>
                </div>
              )}
              {config?.tdee && (
                <div className="grid grid-cols-3 gap-4 text-sm pt-2 border-t border-border mt-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Proteína</p>
                    <p className="font-medium text-protein">
                      {calculateMacroCalories(weightNum * safeParseFloat(proteinPerKg, 0), 'protein').toFixed(0)} kcal
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Gordura</p>
                    <p className="font-medium text-fat">
                      {calculateMacroCalories(weightNum * safeParseFloat(fatPerKg, 0), 'fat').toFixed(0)} kcal
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Carbs</p>
                    <p className="font-medium text-carbs">
                      {calculateMacroCalories(calculatedTdeeCarbs, 'carbs').toFixed(0)} kcal
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
