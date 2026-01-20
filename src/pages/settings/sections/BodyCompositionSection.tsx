import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Target, Percent, Clock, Zap, TrendingDown, TrendingUp, ArrowRight, AlertTriangle, Calculator, CheckCircle, XCircle } from 'lucide-react';
import { cn, safeParseFloat } from '@/lib/utils';
import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';
import { PHASE_LABELS } from '../constants';
import { CALORIES_PER_KG_FAT } from '@/utils/nutrition';

interface BodyCompositionSectionProps {
  targetWeight: string;
  targetBodyFat: string;
  goalDeadline: string;
  autoAdjustDeficit: boolean;
  weight: string;
  goal: Phase;
  config: UserConfiguration | null;
  suggestedPhase: Phase | null;
  onTargetWeightChange: (value: string) => void;
  onTargetBodyFatChange: (value: string) => void;
  onGoalDeadlineChange: (value: string) => void;
  onAutoAdjustDeficitChange: (value: boolean) => void;
  onApplyPhaseSuggestion: () => void;
}

export function BodyCompositionSection({
  targetWeight,
  targetBodyFat,
  goalDeadline,
  autoAdjustDeficit,
  weight,
  goal,
  config,
  suggestedPhase,
  onTargetWeightChange,
  onTargetBodyFatChange,
  onGoalDeadlineChange,
  onAutoAdjustDeficitChange,
  onApplyPhaseSuggestion,
}: BodyCompositionSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Target className="w-5 h-5 text-accent" />
          Metas de Composição Corporal
        </CardTitle>
        <CardDescription>
          Defina suas metas de peso e gordura corporal para acompanhar seu progresso
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="targetWeight">Meta de Peso (kg)</Label>
            <Input
              id="targetWeight"
              type="number"
              step="0.1"
              value={targetWeight}
              onChange={(e) => onTargetWeightChange(e.target.value)}
              placeholder={goal === 'CUT' ? 'Ex: 70' : goal === 'GANHO' ? 'Ex: 80' : 'Ex: 75'}
            />
            {targetWeight && (
              <p className="text-xs text-muted-foreground">
                {(() => {
                  const targetW = safeParseFloat(targetWeight, 0);
                  const currentW = safeParseFloat(weight, 0);
                  if (targetW <= 0 || currentW <= 0) return null;
                  
                  if (targetW < currentW) {
                    return (
                      <span className="flex items-center gap-1 text-orange-500">
                        <TrendingDown className="w-3 h-3" />
                        -{(currentW - targetW).toFixed(1)} kg
                      </span>
                    );
                  }
                  if (targetW > currentW) {
                    return (
                      <span className="flex items-center gap-1 text-green-500">
                        <TrendingUp className="w-3 h-3" />
                        +{(targetW - currentW).toFixed(1)} kg
                      </span>
                    );
                  }
                  return null;
                })()}
              </p>
            )}

            {/* Phase Suggestion Alert */}
            {targetWeight && suggestedPhase && goal !== suggestedPhase && (
              <div className="relative overflow-hidden mt-3 p-4 rounded-xl 
                bg-gradient-to-r from-warning/20 via-warning/10 to-accent/20 
                border-2 border-warning/50 
                animate-attention-pulse
                shadow-lg shadow-warning/20">
                
                <div className="absolute inset-0 bg-gradient-to-r from-warning/5 to-accent/5 animate-pulse-glow pointer-events-none" />
                
                <div className="relative flex items-center gap-3">
                  <div className="flex-shrink-0 p-2 rounded-full bg-warning/30">
                    <AlertTriangle className="w-5 h-5 text-warning animate-bounce-subtle" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground text-sm">
                      ⚠️ Inconsistência Detectada
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Sua meta sugere fase <span className="font-bold text-warning">{PHASE_LABELS[suggestedPhase]}</span>
                    </p>
                  </div>
                  
                  <Button 
                    size="sm" 
                    className="bg-warning text-warning-foreground hover:bg-warning/90 font-semibold shadow-md shrink-0"
                    onClick={onApplyPhaseSuggestion}
                  >
                    <ArrowRight className="w-4 h-4 mr-1" />
                    Aplicar
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="targetBodyFat" className="flex items-center gap-1">
              <Percent className="w-3 h-3" />
              Meta de Gordura Corporal
            </Label>
            <Input
              id="targetBodyFat"
              type="number"
              step="0.1"
              value={targetBodyFat}
              onChange={(e) => onTargetBodyFatChange(e.target.value)}
              placeholder="Ex: 12"
            />
            <p className="text-xs text-muted-foreground">
              Faça bioimpedâncias para acompanhar
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="goalDeadline" className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Data Limite
            </Label>
            <Input
              id="goalDeadline"
              type="date"
              value={goalDeadline}
              onChange={(e) => onGoalDeadlineChange(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
            {goalDeadline && (
              <p className="text-xs text-muted-foreground">
                {(() => {
                  const deadline = new Date(goalDeadline);
                  const today = new Date();
                  const weeks = Math.ceil((deadline.getTime() - today.getTime()) / (7 * 24 * 60 * 60 * 1000));
                  return weeks > 0 ? `${weeks} semanas restantes` : 'Prazo expirado';
                })()}
              </p>
            )}
          </div>
        </div>

        {/* Pace Analysis */}
        {targetWeight && goal !== 'MANTER' && config?.tdee && config?.deficit_percentage !== undefined && (
          <div className="p-4 rounded-lg bg-muted/50 space-y-4">
            <div className="flex items-center gap-2 font-medium">
              <Calculator className="w-4 h-4" />
              <span>Análise de Ritmo</span>
            </div>
            
            {(() => {
              const currentWeightNum = safeParseFloat(weight, 0);
              const targetWeightNum = safeParseFloat(targetWeight, 0);
              if (currentWeightNum <= 0 || targetWeightNum <= 0) return null;
              const weightDiff = Math.abs(currentWeightNum - targetWeightNum);
              const dailyDeficit = config.tdee * Math.abs(config.deficit_percentage);
              const weeklyChange = (dailyDeficit * 7) / CALORIES_PER_KG_FAT;
              const weeksRequired = Math.ceil(weightDiff / weeklyChange);
              
              let weeksAvailable = null;
              let paceStatus: 'on_track' | 'tight' | 'insufficient' | 'no_deadline' = 'no_deadline';
              
              if (goalDeadline) {
                const deadline = new Date(goalDeadline);
                const today = new Date();
                weeksAvailable = Math.ceil((deadline.getTime() - today.getTime()) / (7 * 24 * 60 * 60 * 1000));
                
                if (weeksAvailable >= weeksRequired * 1.1) {
                  paceStatus = 'on_track';
                } else if (weeksAvailable >= weeksRequired) {
                  paceStatus = 'tight';
                } else {
                  paceStatus = 'insufficient';
                }
              }
              
              return (
                <>
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Peso atual → Meta:</span>
                      <span className="font-medium">{currentWeightNum} kg → {targetWeightNum} kg ({goal === 'CUT' ? '-' : '+'}{weightDiff.toFixed(1)} kg)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ritmo atual:</span>
                      <span className={cn("font-medium", goal === 'CUT' ? 'text-orange-500' : 'text-green-500')}>
                        {goal === 'CUT' ? '-' : '+'}{weeklyChange.toFixed(2)} kg/semana
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tempo necessário:</span>
                      <span className="font-medium">~{weeksRequired} semanas ({(weeksRequired / 4).toFixed(1)} meses)</span>
                    </div>
                    {weeksAvailable !== null && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tempo até prazo:</span>
                        <span className="font-medium">{weeksAvailable} semanas</span>
                      </div>
                    )}
                  </div>
                  
                  {paceStatus !== 'no_deadline' && (
                    <div className={cn(
                      "flex items-center gap-2 p-3 rounded-lg",
                      paceStatus === 'on_track' && "bg-success/10 text-success",
                      paceStatus === 'tight' && "bg-warning/10 text-warning",
                      paceStatus === 'insufficient' && "bg-destructive/10 text-destructive"
                    )}>
                      {paceStatus === 'on_track' && <CheckCircle className="w-5 h-5" />}
                      {paceStatus === 'tight' && <AlertTriangle className="w-5 h-5" />}
                      {paceStatus === 'insufficient' && <XCircle className="w-5 h-5" />}
                      <span className="font-medium">
                        {paceStatus === 'on_track' && 'Ritmo adequado para atingir a meta!'}
                        {paceStatus === 'tight' && 'Ritmo apertado - considere ajustar o déficit'}
                        {paceStatus === 'insufficient' && 'Ritmo insuficiente - aumente o déficit ou estenda o prazo'}
                      </span>
                    </div>
                  )}
                  
                  {paceStatus === 'no_deadline' && (
                    <p className="text-xs text-muted-foreground">
                      💡 Defina uma data limite para análise de viabilidade
                    </p>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* Auto-adjust deficit toggle */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border">
          <div className="space-y-0.5">
            <Label htmlFor="autoAdjust" className="font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Ajuste automático de déficit
            </Label>
            <p className="text-xs text-muted-foreground">
              Quando o ritmo estiver abaixo do esperado nos check-ins semanais, ajustar automaticamente o déficit
            </p>
          </div>
          <Switch
            id="autoAdjust"
            checked={autoAdjustDeficit}
            onCheckedChange={onAutoAdjustDeficitChange}
          />
        </div>
      </CardContent>
    </Card>
  );
}
