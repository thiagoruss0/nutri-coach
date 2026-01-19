import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Scale, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Target } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { differenceInDays, parseISO } from 'date-fns';
import { formatLocalDate, parseLocalDate } from '@/hooks/useLocalDate';
import { useUserConfiguration, Phase } from '@/hooks/useUserConfiguration';
import { cn } from '@/lib/utils';

interface WeightRecord {
  date: string;
  weight: number;
}

interface WeightTrendChartProps {
  records: WeightRecord[];
}

// Expected weekly weight change rates by phase (% of body weight)
const PHASE_EXPECTED_RATES: Record<Phase, { min: number; max: number; direction: 'loss' | 'gain' | 'maintain' }> = {
  CUT: { min: -0.75, max: -0.25, direction: 'loss' }, // 0.25-0.75% loss per week
  MANTER: { min: -0.25, max: 0.25, direction: 'maintain' }, // ±0.25% is normal fluctuation
  GANHO: { min: 0.25, max: 0.5, direction: 'gain' }, // 0.25-0.5% gain per week
};

interface TrendAlert {
  type: 'warning' | 'success' | 'danger';
  title: string;
  message: string;
}

export function WeightTrendChart({ records }: WeightTrendChartProps) {
  const { config } = useUserConfiguration();

  const analysis = useMemo(() => {
    if (records.length < 2 || !config) return null;

    const phase = config.goal as Phase;
    const expectedRates = PHASE_EXPECTED_RATES[phase];
    const targetWeight = config.target_weight;

    // Sort records by date
    const sortedRecords = [...records].sort((a, b) => 
      parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime()
    );

    const firstRecord = sortedRecords[0];
    const lastRecord = sortedRecords[sortedRecords.length - 1];
    const daysDiff = differenceInDays(parseISO(lastRecord.date), parseISO(firstRecord.date));
    const weeksDiff = daysDiff / 7;

    if (weeksDiff < 0.5) return null; // Need at least half a week of data

    // CORREÇÃO: Calcular também tendência recente (últimos 14 dias)
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    
    const recentRecords = sortedRecords.filter(r => 
      parseISO(r.date) >= fourteenDaysAgo
    );
    
    const recentFirstRecord = recentRecords.length > 1 ? recentRecords[0] : null;
    const recentDaysDiff = recentFirstRecord 
      ? differenceInDays(parseISO(lastRecord.date), parseISO(recentFirstRecord.date))
      : 0;
    const recentWeeksDiff = recentDaysDiff / 7;
    const recentTotalChange = recentFirstRecord 
      ? lastRecord.weight - recentFirstRecord.weight 
      : 0;
    const recentWeeklyChange = recentWeeksDiff > 0.5 
      ? recentTotalChange / recentWeeksDiff 
      : 0;

    // Calculate actual change
    const totalChange = lastRecord.weight - firstRecord.weight;
    const weeklyChange = totalChange / weeksDiff;
    const weeklyChangePct = (weeklyChange / firstRecord.weight) * 100;

    // Calculate expected weight based on phase
    const expectedWeeklyChange = (expectedRates.min + expectedRates.max) / 2;
    const expectedTotalChange = (firstRecord.weight * expectedWeeklyChange / 100) * weeksDiff;
    const expectedCurrentWeight = firstRecord.weight + expectedTotalChange;

    // Create trend line data
    const chartData = sortedRecords.map((record, index) => {
      const recordDate = parseISO(record.date);
      const daysFromStart = differenceInDays(recordDate, parseISO(firstRecord.date));
      const weeksFromStart = daysFromStart / 7;
      
      // Expected weight at this point
      const expectedAtPoint = firstRecord.weight + (firstRecord.weight * expectedWeeklyChange / 100) * weeksFromStart;
      
      // Min/max expected range
      const minExpected = firstRecord.weight + (firstRecord.weight * expectedRates.min / 100) * weeksFromStart;
      const maxExpected = firstRecord.weight + (firstRecord.weight * expectedRates.max / 100) * weeksFromStart;

      return {
        date: formatLocalDate(record.date, 'dd/MM'),
        fullDate: record.date,
        weight: record.weight,
        expected: Number(expectedAtPoint.toFixed(1)),
        minExpected: Number(minExpected.toFixed(1)),
        maxExpected: Number(maxExpected.toFixed(1)),
      };
    });

    // Generate alerts
    const alerts: TrendAlert[] = [];
    const deviation = lastRecord.weight - expectedCurrentWeight;
    const deviationPct = (deviation / expectedCurrentWeight) * 100;

    if (phase === 'CUT') {
      if (weeklyChangePct > 0.1) {
        alerts.push({
          type: 'danger',
          title: 'Peso aumentando durante CUT',
          message: `Você ganhou ${totalChange.toFixed(1)}kg em ${weeksDiff.toFixed(1)} semanas. Revise sua dieta ou considere ajustar os macros.`,
        });
      } else if (weeklyChangePct > expectedRates.max) {
        alerts.push({
          type: 'warning',
          title: 'Perda de peso abaixo do esperado',
          message: `Taxa de perda: ${Math.abs(weeklyChangePct).toFixed(2)}%/semana. Esperado: ${Math.abs(expectedRates.min).toFixed(2)}-${Math.abs(expectedRates.max).toFixed(2)}%/semana.`,
        });
      } else if (weeklyChangePct < expectedRates.min) {
        alerts.push({
          type: 'warning',
          title: 'Perda de peso muito rápida',
          message: `Perdendo ${Math.abs(weeklyChangePct).toFixed(2)}%/semana. Isso pode causar perda de massa muscular. Considere aumentar calorias.`,
        });
      } else {
        alerts.push({
          type: 'success',
          title: 'Progresso adequado',
          message: `Perda de ${Math.abs(weeklyChangePct).toFixed(2)}%/semana está dentro do ideal para preservar massa muscular.`,
        });
      }
    } else if (phase === 'GANHO') {
      // CORREÇÃO: Priorizar tendência recente sobre tendência histórica
      const hasRecentData = recentWeeksDiff > 0.5 && recentFirstRecord;
      const effectiveWeeklyChange = hasRecentData ? recentWeeklyChange : weeklyChange;
      const effectiveWeeklyChangePct = hasRecentData 
        ? (recentWeeklyChange / recentFirstRecord!.weight) * 100
        : weeklyChangePct;
      
      if (hasRecentData && effectiveWeeklyChangePct >= 0 && weeklyChangePct < 0) {
        // Tendência histórica negativa MAS recente positiva - recuperando peso
        alerts.push({
          type: 'success',
          title: 'Recuperando peso',
          message: `Tendência recente: +${recentTotalChange.toFixed(1)}kg nas últimas ${recentWeeksDiff.toFixed(1)} semanas. Continue assim!`,
        });
      } else if (effectiveWeeklyChangePct < 0) {
        alerts.push({
          type: 'danger',
          title: 'Peso diminuindo durante GANHO',
          message: hasRecentData
            ? `Perdeu ${Math.abs(recentTotalChange).toFixed(1)}kg recentemente. Aumente a ingestão calórica.`
            : `Você perdeu ${Math.abs(totalChange).toFixed(1)}kg. Aumente a ingestão calórica.`,
        });
      } else if (effectiveWeeklyChangePct < expectedRates.min) {
        alerts.push({
          type: 'warning',
          title: 'Ganho abaixo do esperado',
          message: `Taxa de ganho: ${effectiveWeeklyChangePct.toFixed(2)}%/semana. Considere aumentar carboidratos.`,
        });
      } else if (effectiveWeeklyChangePct > expectedRates.max) {
        alerts.push({
          type: 'warning',
          title: 'Ganho acima do ideal',
          message: `Ganhando ${effectiveWeeklyChangePct.toFixed(2)}%/semana. Pode estar acumulando gordura excessiva.`,
        });
      } else {
        alerts.push({
          type: 'success',
          title: 'Progresso adequado',
          message: `Ganho de ${effectiveWeeklyChangePct.toFixed(2)}%/semana está no ritmo ideal para ganho limpo.`,
        });
      }
    } else {
      // MANTER
      if (Math.abs(weeklyChangePct) > 0.5) {
        alerts.push({
          type: 'warning',
          title: 'Peso instável',
          message: `Variação de ${weeklyChangePct > 0 ? '+' : ''}${weeklyChangePct.toFixed(2)}%/semana. Ajuste a ingestão para estabilizar.`,
        });
      } else {
        alerts.push({
          type: 'success',
          title: 'Peso estável',
          message: 'Seu peso está se mantendo dentro da faixa esperada.',
        });
      }
    }

    // Target weight progress
    let targetProgress = null;
    if (targetWeight) {
      const distanceToTarget = targetWeight - lastRecord.weight;
      const progressMade = firstRecord.weight - lastRecord.weight;
      const totalNeeded = firstRecord.weight - targetWeight;
      const progressPct = totalNeeded !== 0 ? (progressMade / totalNeeded) * 100 : 0;

      targetProgress = {
        current: lastRecord.weight,
        target: targetWeight,
        distanceToTarget,
        progressPct: Math.min(Math.max(progressPct, 0), 100),
        weeksToGoal: distanceToTarget !== 0 && weeklyChange !== 0 
          ? Math.abs(distanceToTarget / weeklyChange)
          : null,
      };
    }

    return {
      chartData,
      alerts,
      stats: {
        firstWeight: firstRecord.weight,
        lastWeight: lastRecord.weight,
        totalChange,
        weeklyChange,
        weeklyChangePct,
        weeksDiff,
        expectedCurrentWeight,
        deviation,
        deviationPct,
      },
      targetProgress,
    };
  }, [records, config]);

  if (!analysis || records.length < 2) {
    return (
      <Card className="border-muted">
        <CardContent className="py-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Scale className="w-5 h-5" />
            <div>
              <p className="font-medium">Dados insuficientes</p>
              <p className="text-sm">
                Registre pelo menos 2 pesagens para ver a análise de tendência.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { chartData, alerts, stats, targetProgress } = analysis;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <Scale className="w-5 h-5 text-primary" />
          Tendência de Peso
        </CardTitle>
        <CardDescription>
          Análise de {stats.weeksDiff.toFixed(1)} semanas de dados
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Alerts */}
        {alerts.map((alert, index) => (
          <Alert 
            key={index} 
            className={cn(
              alert.type === 'success' && 'border-success/30 bg-success/5',
              alert.type === 'warning' && 'border-warning/30 bg-warning/5',
              alert.type === 'danger' && 'border-destructive/30 bg-destructive/5',
            )}
          >
            {alert.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-success" />
            ) : alert.type === 'warning' ? (
              <AlertTriangle className="h-4 w-4 text-warning" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            )}
            <AlertTitle className={cn(
              alert.type === 'success' && 'text-success',
              alert.type === 'warning' && 'text-warning',
              alert.type === 'danger' && 'text-destructive',
            )}>
              {alert.title}
            </AlertTitle>
            <AlertDescription>{alert.message}</AlertDescription>
          </Alert>
        ))}

        {/* Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground">Peso Inicial</p>
            <p className="font-display text-xl">{stats.firstWeight.toFixed(1)} kg</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground">Peso Atual</p>
            <p className="font-display text-xl">{stats.lastWeight.toFixed(1)} kg</p>
          </div>
          <div className={cn(
            'p-3 rounded-lg text-center',
            stats.totalChange < 0 ? 'bg-success/10' : stats.totalChange > 0 ? 'bg-warning/10' : 'bg-muted/50'
          )}>
            <p className="text-xs text-muted-foreground">Variação Total</p>
            <p className={cn(
              'font-display text-xl flex items-center justify-center gap-1',
              stats.totalChange < 0 ? 'text-success' : stats.totalChange > 0 ? 'text-warning' : ''
            )}>
              {stats.totalChange > 0 ? <TrendingUp className="w-4 h-4" /> : stats.totalChange < 0 ? <TrendingDown className="w-4 h-4" /> : null}
              {stats.totalChange > 0 ? '+' : ''}{stats.totalChange.toFixed(1)} kg
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground">Taxa Semanal</p>
            <p className="font-display text-xl">
              {stats.weeklyChange > 0 ? '+' : ''}{stats.weeklyChange.toFixed(2)} kg
            </p>
          </div>
        </div>

        {/* Target Progress */}
        {targetProgress && (
          <div className="p-4 rounded-lg border bg-card">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-primary" />
              <span className="font-medium">Progresso para Meta</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{stats.firstWeight.toFixed(1)} kg</span>
                <span className="text-primary font-medium">{targetProgress.target} kg</span>
              </div>
              <div className="h-3 rounded-full bg-muted overflow-hidden">
                <div 
                  className="h-full rounded-full gradient-primary transition-all duration-500"
                  style={{ width: `${targetProgress.progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{targetProgress.progressPct.toFixed(0)}% concluído</span>
                {targetProgress.weeksToGoal !== null && targetProgress.weeksToGoal > 0 && (
                  <span>~{targetProgress.weeksToGoal.toFixed(0)} semanas restantes</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Chart */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis 
                fontSize={11} 
                domain={['dataMin - 1', 'dataMax + 1']}
                tickFormatter={(value) => `${value}kg`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: number, name: string) => [
                  `${value.toFixed(1)} kg`,
                  name === 'weight' ? 'Peso Real' : 
                  name === 'expected' ? 'Esperado' :
                  name === 'minExpected' ? 'Mín. Esperado' :
                  'Máx. Esperado'
                ]}
              />
              {/* Expected range area */}
              <Line 
                type="monotone" 
                dataKey="minExpected" 
                stroke="hsl(var(--muted-foreground))" 
                strokeWidth={1}
                strokeDasharray="3 3"
                dot={false}
                opacity={0.5}
              />
              <Line 
                type="monotone" 
                dataKey="maxExpected" 
                stroke="hsl(var(--muted-foreground))" 
                strokeWidth={1}
                strokeDasharray="3 3"
                dot={false}
                opacity={0.5}
              />
              {/* Expected trend line */}
              <Line 
                type="monotone" 
                dataKey="expected" 
                stroke="hsl(var(--muted-foreground))" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
              {/* Actual weight */}
              <Line 
                type="monotone" 
                dataKey="weight" 
                stroke="hsl(var(--primary))" 
                strokeWidth={3}
                dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              {/* Target weight reference line */}
              {targetProgress && (
                <ReferenceLine 
                  y={targetProgress.target} 
                  stroke="hsl(var(--success))" 
                  strokeDasharray="8 4"
                  strokeWidth={2}
                  label={{ 
                    value: `Meta: ${targetProgress.target}kg`, 
                    position: 'right',
                    fontSize: 10,
                    fill: 'hsl(var(--success))'
                  }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 justify-center text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-primary rounded" />
            <span>Peso Real</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-muted-foreground rounded" style={{ borderStyle: 'dashed' }} />
            <span>Tendência Esperada</span>
          </div>
          {targetProgress && (
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-success rounded" />
              <span>Meta de Peso</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
