import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Target, RefreshCw, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';

interface GoalWeightSectionProps {
  goal: Phase;
  weight: string;
  config: UserConfiguration | null;
  onPhaseChange: (phase: Phase) => void;
  onWeightChange: (value: string) => void;
}

export function GoalWeightSection({
  goal,
  weight,
  config,
  onPhaseChange,
  onWeightChange,
}: GoalWeightSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Target className="w-5 h-5 text-primary" />
          Objetivo e Peso
        </CardTitle>
        <CardDescription>Configure seu objetivo atual e peso para calcular as metas</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Goal Toggle */}
        <div className="space-y-3">
          <Label>Objetivo</Label>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => onPhaseChange('CUT')}
              className={cn(
                'p-4 rounded-xl border-2 transition-all',
                goal === 'CUT' 
                  ? 'border-primary bg-primary/10' 
                  : 'border-muted hover:border-primary/50'
              )}
            >
              <div className="font-display text-xl mb-1">CUT</div>
              <p className="text-xs text-muted-foreground">Perda de gordura</p>
            </button>
            <button
              onClick={() => onPhaseChange('MANTER')}
              className={cn(
                'p-4 rounded-xl border-2 transition-all',
                goal === 'MANTER' 
                  ? 'border-secondary bg-secondary/10' 
                  : 'border-muted hover:border-secondary/50'
              )}
            >
              <div className="font-display text-xl mb-1">MANTER</div>
              <p className="text-xs text-muted-foreground">Manutenção</p>
            </button>
            <button
              onClick={() => onPhaseChange('GANHO')}
              className={cn(
                'p-4 rounded-xl border-2 transition-all',
                goal === 'GANHO' 
                  ? 'border-accent bg-accent/10' 
                  : 'border-muted hover:border-accent/50'
              )}
            >
              <div className="font-display text-xl mb-1">GANHO</div>
              <p className="text-xs text-muted-foreground">Ganho de massa</p>
            </button>
          </div>
        </div>

        {/* Weight with sync indicator */}
        <div className="space-y-2">
          <Label htmlFor="weight" className="flex items-center gap-2">
            Peso Atual (kg)
            {config?.weight_source && config.weight_source !== 'manual' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-secondary/20 text-secondary-foreground">
                <RefreshCw className="w-3 h-3" />
                {config.weight_source === 'evolution' ? 'Evolução' : 'Bioimpedância'}
              </span>
            )}
          </Label>
          <Input
            id="weight"
            type="number"
            step="0.1"
            value={weight}
            onChange={(e) => onWeightChange(e.target.value)}
            className="max-w-xs"
          />
          {config?.weight_synced_at && config.weight_source !== 'manual' && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Sincronizado em {format(new Date(config.weight_synced_at), "dd/MM 'às' HH:mm", { locale: ptBR })}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
