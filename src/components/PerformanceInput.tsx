import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dumbbell, Battery, Loader2 } from 'lucide-react';
import { usePerformanceLogs } from '@/hooks/usePerformanceLogs';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PerformanceInputProps {
  date: string;
  isTrainingDay: boolean;
}

const STRENGTH_LABELS = ['Muito fraca', 'Fraca', 'Normal', 'Boa', 'Excelente'];
const FATIGUE_LABELS = ['Nenhuma', 'Leve', 'Moderada', 'Alta', 'Extrema'];

export function PerformanceInput({ date, isTrainingDay }: PerformanceInputProps) {
  const { log, loading, upsertLog } = usePerformanceLogs(date);
  const [strength, setStrength] = useState<number>(3);
  const [fatigue, setFatigue] = useState<number>(2);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (log) {
      setStrength(log.strength_level);
      setFatigue(log.fatigue_level);
      setHasChanges(false);
    }
  }, [log]);

  // Early return AFTER all hooks
  if (!isTrainingDay) return null;

  const handleStrengthChange = (level: number) => {
    setStrength(level);
    setHasChanges(true);
  };

  const handleFatigueChange = (level: number) => {
    setFatigue(level);
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await upsertLog(strength, fatigue);
      // Only show success if we got a result (not aborted)
      if (result) {
        setHasChanges(false);
        toast.success('Performance registrada!');
      }
    } catch (err) {
      const errorMessage = (err as Error)?.message || '';
      // Only show error toast if it's not an abort error
      if (!errorMessage.toLowerCase().includes('abort')) {
        toast.error('Erro ao salvar');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardContent className="py-6 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Dumbbell className="h-4 w-4 text-primary" />
          Como foi o treino de hoje?
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Strength Level */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Dumbbell className="h-3.5 w-3.5" />
              Força
            </span>
            <span className="text-xs text-muted-foreground">
              {STRENGTH_LABELS[strength - 1]}
            </span>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((level) => (
              <Button
                key={`strength-${level}`}
                variant={strength === level ? 'default' : 'outline'}
                size="sm"
                className={cn(
                  'flex-1 h-9 font-medium',
                  strength === level && 'bg-primary text-primary-foreground'
                )}
                onClick={() => handleStrengthChange(level)}
              >
                {level}
              </Button>
            ))}
          </div>
        </div>

        {/* Fatigue Level */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Battery className="h-3.5 w-3.5" />
              Fadiga
            </span>
            <span className="text-xs text-muted-foreground">
              {FATIGUE_LABELS[fatigue - 1]}
            </span>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((level) => (
              <Button
                key={`fatigue-${level}`}
                variant={fatigue === level ? 'default' : 'outline'}
                size="sm"
                className={cn(
                  'flex-1 h-9 font-medium',
                  fatigue === level && 'bg-destructive text-destructive-foreground'
                )}
                onClick={() => handleFatigueChange(level)}
              >
                {level}
              </Button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        {hasChanges && (
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full"
            size="sm"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              'Salvar'
            )}
          </Button>
        )}

        {log && !hasChanges && (
          <p className="text-xs text-muted-foreground text-center">
            ✓ Registrado
          </p>
        )}
      </CardContent>
    </Card>
  );
}
