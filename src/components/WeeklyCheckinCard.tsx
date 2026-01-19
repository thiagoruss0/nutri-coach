import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { useWeeklyCheckin, PaceStatus } from '@/hooks/useWeeklyCheckin';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { cn } from '@/lib/utils';
import { 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  CheckCircle2,
  Calendar,
  Scale,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

// Descrições dinâmicas baseadas no objetivo
const getStatusDescription = (status: PaceStatus, isGaining: boolean): string => {
  const descriptions: Record<PaceStatus, { gain: string; cut: string }> = {
    ahead: {
      gain: 'Você está ganhando peso mais rápido que o esperado',
      cut: 'Você está perdendo peso mais rápido que o esperado',
    },
    on_track: {
      gain: 'Seu ganho de peso está alinhado com a meta',
      cut: 'Seu progresso está alinhado com a projeção',
    },
    behind: {
      gain: 'Você está ganhando peso mais devagar que o esperado',
      cut: 'Você está perdendo peso mais devagar que o esperado',
    },
    significantly_behind: {
      gain: 'Você está ganhando peso significativamente mais devagar',
      cut: 'Você está significativamente atrás do ritmo',
    },
  };
  return descriptions[status][isGaining ? 'gain' : 'cut'];
};

const paceStatusConfig: Record<PaceStatus, {
  label: string;
  color: string;
  bgColor: string;
  icon: React.ElementType;
}> = {
  ahead: {
    label: 'Acima do ritmo',
    color: 'text-success',
    bgColor: 'bg-success/10 border-success/30',
    icon: TrendingUp,
  },
  on_track: {
    label: 'No ritmo',
    color: 'text-primary',
    bgColor: 'bg-primary/10 border-primary/30',
    icon: Target,
  },
  behind: {
    label: 'Abaixo do ritmo',
    color: 'text-warning',
    bgColor: 'bg-warning/10 border-warning/30',
    icon: TrendingDown,
  },
  significantly_behind: {
    label: 'Muito atrás',
    color: 'text-destructive',
    bgColor: 'bg-destructive/10 border-destructive/30',
    icon: AlertCircle,
  },
};

export function WeeklyCheckinCard() {
  const { analysis, isProcessing, saveCheckin } = useWeeklyCheckin();
  const { config } = useUserConfiguration();
  const [applyAdjustment, setApplyAdjustment] = useState(config?.auto_adjust_deficit ?? false);
  const [notes, setNotes] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  if (!analysis?.isCheckinDue || !config) return null;

  const statusConfig = paceStatusConfig[analysis.paceStatus];
  const StatusIcon = statusConfig.icon;
  const hasAdjustment = analysis.suggestedDeficitAdjustment !== 0;
  const isGaining = config.goal === 'GANHO';

  const handleConfirmCheckin = () => {
    saveCheckin({
      applyAdjustment: hasAdjustment && applyAdjustment,
      notes: notes || undefined,
    });
  };

  const formatDeficit = (value: number) => `${(value * 100).toFixed(1)}%`;

  return (
    <Card className={cn(
      "border-2 overflow-hidden",
      statusConfig.bgColor
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("p-2 rounded-full", statusConfig.bgColor)}>
              <Calendar className={cn("w-5 h-5", statusConfig.color)} />
            </div>
            <div>
              <CardTitle className="text-lg">Check-in Semanal</CardTitle>
              <p className="text-sm text-muted-foreground">
                Última medição: {analysis.daysSinceLastWeight} dias atrás
              </p>
            </div>
          </div>
          <Badge 
            variant="outline" 
            className={cn("font-medium", statusConfig.color, statusConfig.bgColor)}
          >
            <StatusIcon className="w-3 h-3 mr-1" />
            {statusConfig.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Weight Comparison */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Target className="w-4 h-4" />
              <span>Peso Esperado</span>
            </div>
            <p className="font-display text-2xl">
              {analysis.expectedWeight.toFixed(1)} kg
            </p>
          </div>
          
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Scale className="w-4 h-4" />
              <span>Peso Atual</span>
            </div>
            <p className="font-display text-2xl">
              {analysis.actualWeight?.toFixed(1) ?? '--'} kg
            </p>
          </div>
        </div>

        {/* Near Goal Message */}
        {config.target_weight && analysis.actualWeight && 
          Math.abs(config.target_weight - analysis.actualWeight) <= 0.5 && (
          <div className="p-3 rounded-lg border border-success/50 bg-success/10">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-success" />
              <div>
                <p className="font-medium text-success">Quase na meta!</p>
                <p className="text-sm text-muted-foreground">
                  Você está a apenas {Math.abs(config.target_weight - analysis.actualWeight).toFixed(1)} kg 
                  do seu objetivo de {config.target_weight} kg
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Deviation */}
        <div className={cn(
          "p-3 rounded-lg border",
          statusConfig.bgColor
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StatusIcon className={cn("w-5 h-5", statusConfig.color)} />
              <div>
                <p className="font-medium">{getStatusDescription(analysis.paceStatus, isGaining)}</p>
                <p className="text-sm text-muted-foreground">
                  Desvio: {analysis.deviation > 0 ? '+' : ''}{analysis.deviation.toFixed(2)} kg 
                  ({analysis.deviationPercentage > 0 ? '+' : ''}{analysis.deviationPercentage.toFixed(1)}%)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Adjustment Suggestion - Only for CUT or when using TDEE */}
        {hasAdjustment && config.use_tdee_based_targets && (
          <div className="p-4 rounded-lg border border-dashed border-primary/50 bg-primary/5">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-primary mt-0.5" />
              <div className="flex-1 space-y-3">
                <div>
                  <p className="font-medium text-primary">Sugestão de Ajuste</p>
                  <p className="text-sm text-muted-foreground">
                    {isGaining ? (
                      // Para GANHO
                      analysis.paceStatus === 'ahead' 
                        ? 'Você pode manter ou reduzir levemente as calorias'
                        : 'Considere aumentar as calorias para acelerar o ganho'
                    ) : (
                      // Para CUT
                      <>
                        {analysis.paceStatus === 'ahead' ? 'Reduzir' : 'Aumentar'} déficit de{' '}
                        <span className="font-medium">{formatDeficit(config.deficit_percentage || 0)}</span>
                        {' '}para{' '}
                        <span className="font-medium">{formatDeficit(analysis.newDeficitPercentage)}</span>
                      </>
                    )}
                  </p>
                </div>
                
                {!isGaining && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="apply-adjustment"
                      checked={applyAdjustment}
                      onCheckedChange={(checked) => setApplyAdjustment(checked === true)}
                    />
                    <label 
                      htmlFor="apply-adjustment" 
                      className="text-sm cursor-pointer"
                    >
                      Aplicar ajuste automaticamente
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Notes */}
        <Collapsible open={showDetails} onOpenChange={setShowDetails}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between">
              <span>Adicionar notas</span>
              {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <Textarea
              placeholder="Como você se sentiu essa semana? Alguma observação sobre treino ou dieta?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </CollapsibleContent>
        </Collapsible>

        {/* Confirm Button */}
        <Button 
          onClick={handleConfirmCheckin}
          disabled={isProcessing}
          className="w-full"
          size="lg"
        >
          <CheckCircle2 className="w-4 h-4 mr-2" />
          {isProcessing ? 'Salvando...' : 'Confirmar Check-in'}
        </Button>
      </CardContent>
    </Card>
  );
}
