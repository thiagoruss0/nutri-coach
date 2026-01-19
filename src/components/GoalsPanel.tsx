import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Target, Edit, TrendingDown, TrendingUp, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { useUserConfiguration, Phase } from '@/hooks/useUserConfiguration';
import { cn } from '@/lib/utils';
import { differenceInDays } from 'date-fns';
import { formatLocalDate, parseLocalDate } from '@/hooks/useLocalDate';

interface GoalsPanelProps {
  currentWeight: number | null;
  currentBodyFat: number | null;
}

export function GoalsPanel({ currentWeight, currentBodyFat }: GoalsPanelProps) {
  const { config, updateConfig, loading } = useUserConfiguration();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [targetWeight, setTargetWeight] = useState('');
  const [targetBodyFat, setTargetBodyFat] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPhaseSuggestion, setShowPhaseSuggestion] = useState(false);

  useEffect(() => {
    if (config) {
      setTargetWeight(config.target_weight?.toString() || '');
      setTargetBodyFat(config.target_body_fat?.toString() || '');
      setGoalDeadline(config.goal_deadline || '');
    }
  }, [config]);

  // Calculate suggested phase based on target vs current weight
  const suggestedPhase = useMemo((): Phase | null => {
    if (!targetWeight || !currentWeight) return null;
    
    const target = parseFloat(targetWeight);
    const current = currentWeight;
    const diff = target - current;
    
    if (diff < -1) return 'CUT';
    if (diff > 1) return 'GANHO';
    return 'MANTER';
  }, [targetWeight, currentWeight]);

  const phaseLabels: Record<Phase, string> = {
    'CUT': 'CUT (Perda)',
    'MANTER': 'MANTER',
    'GANHO': 'GANHO (Massa)'
  };

  const performSave = async (newGoal?: Phase) => {
    setSaving(true);
    await updateConfig({
      target_weight: targetWeight ? parseFloat(targetWeight) : null,
      target_body_fat: targetBodyFat ? parseFloat(targetBodyFat) : null,
      goal_deadline: goalDeadline || null,
      ...(newGoal && { goal: newGoal }),
    });
    setSaving(false);
    setShowPhaseSuggestion(false);
    setDialogOpen(false);
  };

  const handleSave = async () => {
    // Check if there's a phase inconsistency
    if (suggestedPhase && config?.goal !== suggestedPhase) {
      setShowPhaseSuggestion(true);
      return;
    }
    
    await performSave();
  };

  if (loading || !config) return null;

  const hasGoals = config.target_weight || config.target_body_fat;

  // Calculate progress
  const calculateWeightProgress = () => {
    if (!config.target_weight || !currentWeight) return null;
    const startWeight = config.current_weight;
    const targetWeight = config.target_weight;
    const diff = startWeight - targetWeight;
    
    if (diff === 0) return 100;
    
    const currentDiff = startWeight - currentWeight;
    const progress = (currentDiff / diff) * 100;
    return Math.min(Math.max(progress, 0), 100);
  };

  const calculateBodyFatProgress = () => {
    if (!config.target_body_fat || !currentBodyFat) return null;
    // Assuming start body fat was higher for cut, lower for gain
    const phase = config.goal;
    
    if (phase === 'CUT' || phase === 'MANTER') {
      // Lower is better
      const estimatedStart = currentBodyFat + 5; // Estimate
      const diff = estimatedStart - config.target_body_fat;
      if (diff <= 0) return 100;
      const currentDiff = estimatedStart - currentBodyFat;
      return Math.min(Math.max((currentDiff / diff) * 100, 0), 100);
    }
    return null;
  };

  const weightProgress = calculateWeightProgress();
  const bodyFatProgress = calculateBodyFatProgress();

  const daysRemaining = config.goal_deadline 
    ? differenceInDays(parseLocalDate(config.goal_deadline), new Date())
    : null;

  const getWeightStatus = () => {
    if (!config.target_weight || !currentWeight) return null;
    const diff = currentWeight - config.target_weight;
    
    if (Math.abs(diff) < 0.5) return { status: 'achieved', message: 'Meta atingida! 🎉' };
    if (diff > 0) return { status: 'above', message: `${diff.toFixed(1)} kg acima da meta` };
    return { status: 'below', message: `${Math.abs(diff).toFixed(1)} kg abaixo da meta` };
  };

  const getBodyFatStatus = () => {
    if (!config.target_body_fat || !currentBodyFat) return null;
    const diff = currentBodyFat - config.target_body_fat;
    
    if (Math.abs(diff) < 0.5) return { status: 'achieved', message: 'Meta atingida! 🎉' };
    if (diff > 0) return { status: 'above', message: `${diff.toFixed(1)}% acima da meta` };
    return { status: 'below', message: `${Math.abs(diff).toFixed(1)}% abaixo da meta` };
  };

  const weightStatus = getWeightStatus();
  const bodyFatStatus = getBodyFatStatus();

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <Target className="w-5 h-5 text-primary" />
            Metas de Composição
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <Edit className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Definir Metas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="target-weight">Meta de Peso (kg)</Label>
                  <Input
                    id="target-weight"
                    type="number"
                    step="0.1"
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(e.target.value)}
                    placeholder="Ex: 75.0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target-bf">Meta de Gordura Corporal (%)</Label>
                  <Input
                    id="target-bf"
                    type="number"
                    step="0.1"
                    value={targetBodyFat}
                    onChange={(e) => setTargetBodyFat(e.target.value)}
                    placeholder="Ex: 15.0"
                  />
                </div>
              <div className="space-y-2">
                  <Label htmlFor="deadline">Prazo (opcional)</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                  />
                </div>

                {/* Phase Suggestion Alert */}
                {showPhaseSuggestion && suggestedPhase && config && (
                  <div className="p-4 rounded-lg bg-warning/10 border border-warning/30 space-y-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 text-warning mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <p className="font-medium text-foreground">Sugestão de Ajuste de Fase</p>
                        <p className="text-sm text-muted-foreground">
                          Sua meta de peso ({targetWeight} kg) sugere fase{' '}
                          <span className="font-medium text-foreground">{phaseLabels[suggestedPhase]}</span>, 
                          mas você está em{' '}
                          <span className="font-medium text-foreground">{phaseLabels[config.goal]}</span>.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => performSave(suggestedPhase)}
                        className="flex-1"
                        disabled={saving}
                      >
                        <ArrowRight className="w-4 h-4 mr-2" />
                        {saving ? 'Salvando...' : `Mudar para ${suggestedPhase}`}
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => performSave()}
                        disabled={saving}
                      >
                        Manter {config.goal}
                      </Button>
                    </div>
                  </div>
                )}

                {!showPhaseSuggestion && (
                  <Button 
                    onClick={handleSave} 
                    className="w-full gradient-primary"
                    disabled={saving}
                  >
                    {saving ? 'Salvando...' : 'Salvar Metas'}
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasGoals ? (
          <div className="text-center py-4">
            <p className="text-muted-foreground text-sm mb-3">
              Defina suas metas de peso e gordura corporal para acompanhar o progresso.
            </p>
            <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
              <Target className="w-4 h-4 mr-2" />
              Definir Metas
            </Button>
          </div>
        ) : (
          <>
            {/* Weight Goal */}
            {config.target_weight && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Peso</span>
                  <span className="font-medium">
                    {currentWeight?.toFixed(1) || '?'} → {config.target_weight} kg
                  </span>
                </div>
                {weightProgress !== null && (
                  <Progress value={weightProgress} className="h-2" />
                )}
                {weightStatus && (
                  <div className={cn(
                    'flex items-center gap-2 text-xs',
                    weightStatus.status === 'achieved' ? 'text-success' :
                    weightStatus.status === 'above' && config.goal === 'CUT' ? 'text-warning' :
                    'text-muted-foreground'
                  )}>
                    {weightStatus.status === 'achieved' ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : weightStatus.status === 'above' ? (
                      <TrendingDown className="w-3 h-3" />
                    ) : (
                      <TrendingUp className="w-3 h-3" />
                    )}
                    {weightStatus.message}
                  </div>
                )}
              </div>
            )}

            {/* Body Fat Goal */}
            {config.target_body_fat && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gordura Corporal</span>
                  <span className="font-medium">
                    {currentBodyFat?.toFixed(1) || '?'}% → {config.target_body_fat}%
                  </span>
                </div>
                {bodyFatProgress !== null && (
                  <Progress value={bodyFatProgress} className="h-2" />
                )}
                {bodyFatStatus && (
                  <div className={cn(
                    'flex items-center gap-2 text-xs',
                    bodyFatStatus.status === 'achieved' ? 'text-success' :
                    bodyFatStatus.status === 'above' ? 'text-warning' :
                    'text-muted-foreground'
                  )}>
                    {bodyFatStatus.status === 'achieved' ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : bodyFatStatus.status === 'above' ? (
                      <AlertTriangle className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {bodyFatStatus.message}
                  </div>
                )}
              </div>
            )}

            {/* Deadline */}
            {daysRemaining !== null && (
              <div className={cn(
                'p-3 rounded-lg text-sm',
                daysRemaining < 0 ? 'bg-destructive/10 text-destructive' :
                daysRemaining < 14 ? 'bg-warning/10 text-warning' :
                'bg-muted'
              )}>
                {daysRemaining < 0 ? (
                  <p>Prazo expirado há {Math.abs(daysRemaining)} dias</p>
                ) : daysRemaining === 0 ? (
                  <p>Prazo: Hoje!</p>
                ) : (
                  <p>
                    Prazo: {formatLocalDate(config.goal_deadline!, "d 'de' MMMM")} 
                    <span className="text-muted-foreground"> ({daysRemaining} dias restantes)</span>
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
