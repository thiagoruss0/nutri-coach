import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine,
  Line,
  ComposedChart,
  Scatter
} from 'recharts';
import { addWeeks, format, differenceInWeeks, isAfter, isBefore, startOfMonth, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CheckCircle, AlertTriangle, XCircle, Calendar, TrendingDown, TrendingUp, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { CALORIES_PER_KG_FAT } from '@/utils/nutrition';

interface WeightProjectionChartProps {
  currentWeight: number;
  targetWeight: number;
  deadline?: string | null;
  actualRecords?: { date: string; weight: number }[];
}

interface ProjectionPoint {
  date: string;
  dateLabel: string;
  week: number;
  projected: number;
  actual?: number | null;
  isMonthStart?: boolean;
  isGoal?: boolean;
  isDeadline?: boolean;
}

interface MonthlyCheckpoint {
  date: Date;
  dateLabel: string;
  projected: number;
  isPast: boolean;
  isNext: boolean;
}

export function WeightProjectionChart({ 
  currentWeight, 
  targetWeight, 
  deadline,
  actualRecords = []
}: WeightProjectionChartProps) {
  const { config } = useUserConfiguration();

  // Calculate weekly weight change based on target direction and TDEE
  const weeklyChange = useMemo(() => {
    const isGaining = targetWeight > currentWeight;
    const weightDiff = Math.abs(targetWeight - currentWeight);
    
    // CORREÇÃO: Remover threshold de 0.3kg que causava weeklyChange = 0
    // Usar taxa mínima proporcional quando próximo da meta
    const minWeeklyChange = 0.05; // 50g/semana mínimo
    
    // Se tem TDEE configurado, usar para cálculo baseado em calorias
    if (config?.use_tdee_based_targets && config.tdee) {
      if (isGaining) {
        // Para ganho: superávit de ~10% para ganho saudável
        const surplusPercentage = 0.10;
        const dailySurplus = config.tdee * surplusPercentage;
        const weeklySurplus = dailySurplus * 7;
        const calculatedChange = weeklySurplus / CALORIES_PER_KG_FAT;
        // Garantir taxa mínima se muito próximo da meta
        return weightDiff < 0.3 ? minWeeklyChange : calculatedChange;
      } else {
        // Para perda: usar deficit_percentage configurado
        const deficitPct = config.deficit_percentage || 0.20;
        const dailyDeficit = config.tdee * deficitPct;
        const weeklyDeficit = dailyDeficit * 7;
        const calculatedChange = -(weeklyDeficit / CALORIES_PER_KG_FAT);
        // Garantir taxa mínima se muito próximo da meta
        return weightDiff < 0.3 ? -minWeeklyChange : calculatedChange;
      }
    }
    
    // Fallback padrão baseado na direção
    if (weightDiff < 0.3) {
      return isGaining ? minWeeklyChange : -minWeeklyChange;
    }
    return isGaining ? 0.25 : -0.5;
  }, [config, targetWeight, currentWeight]);

  // Verificar consistência entre goal e target
  const goalMismatch = useMemo(() => {
    if (!config) return null;
    
    const isGaining = targetWeight > currentWeight;
    const isLosing = targetWeight < currentWeight;
    const diff = Math.abs(targetWeight - currentWeight);
    
    if (diff < 0.5) return null; // Próximo o suficiente
    
    if (config.goal === 'CUT' && isGaining) {
      return 'Sua meta é perder peso (CUT), mas o peso alvo é maior que o atual.';
    }
    if (config.goal === 'GANHO' && isLosing) {
      return 'Sua meta é ganhar peso (GANHO), mas o peso alvo é menor que o atual.';
    }
    if (config.goal === 'MANTER' && diff > 2) {
      return `Sua fase é MANTER, mas há uma diferença de ${diff.toFixed(1)}kg até a meta. Considere mudar para ${isGaining ? 'GANHO' : 'CUT'}.`;
    }
    
    return null;
  }, [config, targetWeight, currentWeight]);

  // Generate projection data
  const projectionData = useMemo(() => {
    const points: ProjectionPoint[] = [];
    const today = new Date();
    let projectedWeight = currentWeight;
    let weekNumber = 0;
    const maxWeeks = 52;
    const isGaining = targetWeight > currentWeight;

    // Generate weekly points until goal reached or max weeks
    while (weekNumber <= maxWeeks) {
      const pointDate = addWeeks(today, weekNumber);
      const reachedGoal = isGaining 
        ? projectedWeight >= targetWeight 
        : projectedWeight <= targetWeight;

      if (reachedGoal && weekNumber > 0) {
        // Add final goal point
        points.push({
          date: format(pointDate, 'yyyy-MM-dd'),
          dateLabel: format(pointDate, 'dd/MM'),
          week: weekNumber,
          projected: targetWeight,
          isGoal: true,
        });
        break;
      }

      points.push({
        date: format(pointDate, 'yyyy-MM-dd'),
        dateLabel: format(pointDate, 'dd/MM'),
        week: weekNumber,
        projected: Math.round(projectedWeight * 10) / 10,
        isMonthStart: pointDate.getDate() <= 7,
      });

      projectedWeight += weeklyChange;
      weekNumber++;
    }

    return points;
  }, [currentWeight, targetWeight, weeklyChange]);

  // Add actual weight records to chart data
  const chartData = useMemo(() => {
    return projectionData.map(point => {
      const actualRecord = actualRecords.find(r => r.date === point.date);
      return {
        ...point,
        actual: actualRecord?.weight || null,
      };
    });
  }, [projectionData, actualRecords]);

  // Generate monthly checkpoints - CORREÇÃO: Calcular peso diretamente
  const monthlyCheckpoints = useMemo((): MonthlyCheckpoint[] => {
    const checkpoints: MonthlyCheckpoint[] = [];
    const today = new Date();
    let currentMonth = startOfMonth(addMonths(today, 1));
    const isGaining = targetWeight > currentWeight;
    
    // Get up to 6 monthly checkpoints
    for (let i = 0; i < 6; i++) {
      const weeksFromNow = differenceInWeeks(currentMonth, today);
      const isPast = isBefore(currentMonth, today);
      
      // CORREÇÃO: Calcular peso projetado diretamente
      let projectedWeight = currentWeight + (weeklyChange * weeksFromNow);
      
      // Limitar ao peso alvo (não ultrapassar meta)
      if (isGaining) {
        projectedWeight = Math.min(projectedWeight, targetWeight);
      } else {
        projectedWeight = Math.max(projectedWeight, targetWeight);
      }
      
      checkpoints.push({
        date: currentMonth,
        dateLabel: format(currentMonth, 'MMM/yy', { locale: ptBR }),
        projected: Number(projectedWeight.toFixed(1)),
        isPast,
        isNext: checkpoints.length === 0,
      });
      
      currentMonth = addMonths(currentMonth, 1);
    }
    
    return checkpoints;
  }, [currentWeight, targetWeight, weeklyChange]);

  // Deadline analysis
  const deadlineAnalysis = useMemo(() => {
    if (!deadline) return null;
    
    const deadlineDate = new Date(deadline);
    const today = new Date();
    const weeksUntilDeadline = differenceInWeeks(deadlineDate, today);
    const weightDiff = Math.abs(targetWeight - currentWeight);
    const weeksToGoal = Math.abs(weightDiff / weeklyChange);
    
    const margin = weeksUntilDeadline / weeksToGoal;
    
    let status: 'on_track' | 'tight' | 'insufficient';
    if (margin >= 1.1) {
      status = 'on_track';
    } else if (margin >= 0.9) {
      status = 'tight';
    } else {
      status = 'insufficient';
    }
    
    return {
      weeksUntilDeadline: Math.max(0, weeksUntilDeadline),
      weeksToGoal: Math.round(weeksToGoal),
      status,
      deadlineDate,
    };
  }, [deadline, targetWeight, currentWeight, weeklyChange]);

  // Calculate chart domain
  const yDomain = useMemo(() => {
    const allValues = [
      currentWeight, 
      targetWeight, 
      ...actualRecords.map(r => r.weight)
    ];
    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    const padding = (max - min) * 0.1;
    return [Math.floor(min - padding), Math.ceil(max + padding)];
  }, [currentWeight, targetWeight, actualRecords]);

  if (!targetWeight || targetWeight === currentWeight) {
    return null;
  }

  const isGaining = targetWeight > currentWeight;
  const weightDiff = Math.abs(targetWeight - currentWeight);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="font-display text-2xl flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Projeção de Peso
            </CardTitle>
            <CardDescription>
              Visualize sua jornada de {currentWeight} kg até {targetWeight} kg
            </CardDescription>
          </div>
          
          {deadlineAnalysis && (
            <Badge 
              variant="outline" 
              className={cn(
                "flex items-center gap-1",
                deadlineAnalysis.status === 'on_track' && "border-success text-success",
                deadlineAnalysis.status === 'tight' && "border-warning text-warning",
                deadlineAnalysis.status === 'insufficient' && "border-destructive text-destructive",
              )}
            >
              {deadlineAnalysis.status === 'on_track' && <CheckCircle className="w-3 h-3" />}
              {deadlineAnalysis.status === 'tight' && <AlertTriangle className="w-3 h-3" />}
              {deadlineAnalysis.status === 'insufficient' && <XCircle className="w-3 h-3" />}
              {deadlineAnalysis.status === 'on_track' && 'No ritmo'}
              {deadlineAnalysis.status === 'tight' && 'Ritmo apertado'}
              {deadlineAnalysis.status === 'insufficient' && 'Ritmo insuficiente'}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Deadline Analysis Card */}
        {deadlineAnalysis && (
          <div className={cn(
            "p-4 rounded-lg border",
            deadlineAnalysis.status === 'on_track' && "bg-success/5 border-success/20",
            deadlineAnalysis.status === 'tight' && "bg-warning/5 border-warning/20",
            deadlineAnalysis.status === 'insufficient' && "bg-destructive/5 border-destructive/20",
          )}>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4" />
              <span className="font-medium">
                Prazo: {format(deadlineAnalysis.deadlineDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Semanas até o prazo:</span>
                <span className="ml-2 font-medium">{deadlineAnalysis.weeksUntilDeadline}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Semanas necessárias:</span>
                <span className="ml-2 font-medium">{deadlineAnalysis.weeksToGoal}</span>
              </div>
            </div>
          </div>
        )}

        {/* Goal Mismatch Alert */}
        {goalMismatch && (
          <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 text-sm">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
              <div>
                <p className="text-foreground">{goalMismatch}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Ajuste seu objetivo nas Configurações para uma projeção mais precisa.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Chart */}
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="projectionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="dateLabel" 
                fontSize={11}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                interval="preserveStartEnd"
              />
              <YAxis 
                fontSize={11}
                domain={yDomain}
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(value) => `${value} kg`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number, name: string) => [
                  `${value?.toFixed(1)} kg`,
                  name === 'projected' ? 'Projetado' : 'Peso Real'
                ]}
                labelFormatter={(label) => `Data: ${label}`}
              />
              
              {/* Target weight reference line */}
              <ReferenceLine 
                y={targetWeight} 
                stroke="hsl(var(--success))"
                strokeDasharray="4 4"
                label={{ 
                  value: `Meta: ${targetWeight} kg`, 
                  position: 'right',
                  fill: 'hsl(var(--success))',
                  fontSize: 11,
                }}
              />
              
              {/* Deadline reference line */}
              {deadline && (
                <ReferenceLine 
                  x={format(new Date(deadline), 'dd/MM')}
                  stroke="hsl(var(--destructive))"
                  strokeDasharray="4 4"
                  label={{
                    value: '📅 Deadline',
                    position: 'top',
                    fill: 'hsl(var(--destructive))',
                    fontSize: 11,
                  }}
                />
              )}
              
              {/* Projection area */}
              <Area 
                type="monotone" 
                dataKey="projected" 
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#projectionGradient)"
                dot={false}
                name="Projetado"
              />
              
              {/* Actual weight line */}
              <Line 
                type="monotone" 
                dataKey="actual" 
                stroke="hsl(var(--accent))"
                strokeWidth={2}
                dot={{ fill: 'hsl(var(--accent))', r: 4 }}
                connectNulls
                name="Peso Real"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary" />
            <span>Projeção</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-accent" />
            <span>Peso Real</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-success" style={{ borderStyle: 'dashed' }} />
            <span>Meta ({targetWeight} kg)</span>
          </div>
          {deadline && (
            <div className="flex items-center gap-2">
              <div className="w-6 h-0.5 bg-destructive" style={{ borderStyle: 'dashed' }} />
              <span>Deadline</span>
            </div>
          )}
        </div>

        {/* Monthly Checkpoints */}
        {monthlyCheckpoints.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Checkpoints Mensais
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {monthlyCheckpoints.map((checkpoint, idx) => (
                <div 
                  key={idx} 
                  className={cn(
                    "p-3 rounded-lg text-center border transition-colors",
                    checkpoint.isPast && "bg-muted/50 opacity-60",
                    checkpoint.isNext && "border-primary bg-primary/5 ring-1 ring-primary/20"
                  )}
                >
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {checkpoint.dateLabel}
                  </p>
                  <p className="font-display text-lg">
                    {checkpoint.projected.toFixed(1)} kg
                  </p>
                  {checkpoint.isNext && (
                    <Badge variant="outline" className="text-xs mt-1 border-primary text-primary">
                      Próximo
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Peso Atual</p>
            <p className="font-display text-xl">{currentWeight} kg</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Meta</p>
            <p className="font-display text-xl">{targetWeight} kg</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Diferença</p>
            <p className={cn(
              "font-display text-xl flex items-center justify-center gap-1",
              isGaining ? "text-success" : "text-primary"
            )}>
              {isGaining ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {isGaining ? '+' : '-'}{weightDiff.toFixed(1)} kg
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Ritmo Semanal</p>
            <p className="font-display text-xl">
              {weeklyChange > 0 ? '+' : ''}{weeklyChange.toFixed(2)} kg
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
