import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Scale, CheckCircle, Loader2, TrendingDown, TrendingUp, Target, RefreshCcw, Clock, AlertTriangle } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip as RechartsTooltip } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useDailyWeight } from '@/hooks/useDailyWeight';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConfetti } from '@/hooks/useConfetti';
import { cn } from '@/lib/utils';

interface QuickWeightCardProps {
  selectedDate?: string; // formato 'yyyy-MM-dd'
}

export function QuickWeightCard({ selectedDate }: QuickWeightCardProps) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const isViewingPastDate = selectedDate && selectedDate !== today;
  
  const { 
    selectedDateRecord,
    lastRecord, 
    last7DaysData,
    weeklyChange, 
    distanceToGoal, 
    hasLoggedSelectedDate, 
    saveWeight, 
    isSaving,
    isLoading,
    syncInfo,
    forceSync,
    isSyncing 
  } = useDailyWeight(selectedDate);
  
  const { config } = useUserConfiguration();
  const { celebrate } = useConfetti();
  
  const [weight, setWeight] = useState('');
  const [hasEdited, setHasEdited] = useState(false);

  // Inicializar com peso da data selecionada ou último peso registrado
  useEffect(() => {
    if (!hasEdited) {
      if (selectedDateRecord) {
        setWeight(selectedDateRecord.weight.toString());
      } else if (lastRecord) {
        setWeight(lastRecord.weight.toString());
      }
    }
  }, [selectedDateRecord, lastRecord, hasEdited]);

  const handleWeightChange = (value: string) => {
    setWeight(value);
    setHasEdited(true);
  };

  const handleSave = async () => {
    const value = parseFloat(weight);
    if (isNaN(value) || value <= 0 || value > 500) {
      return;
    }
    
    const previousWeight = lastRecord?.weight;
    await saveWeight(value);
    setHasEdited(false);
    
    // Celebrar se atingiu meta semanal esperada (perda de ~0.5kg para CUT)
    if (config?.goal === 'CUT' && previousWeight && value < previousWeight) {
      const weeklyLoss = previousWeight - value;
      if (weeklyLoss >= 0.5) {
        celebrate();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  const formatDate = (dateStr: string) => 
    format(new Date(dateStr), "dd/MM", { locale: ptBR });

  // Mostrar peso da data selecionada ou fallback para último registro
  const currentWeight = selectedDateRecord?.weight ?? lastRecord?.weight;
  const displayDate = selectedDateRecord?.date ?? lastRecord?.date;

  // Determinar cor da variação semanal baseado no objetivo
  const getWeeklyChangeColor = () => {
    if (weeklyChange === null) return 'text-muted-foreground';
    
    if (config?.goal === 'CUT') {
      return weeklyChange <= 0 ? 'text-success' : 'text-warning';
    } else if (config?.goal === 'GANHO') {
      return weeklyChange >= 0 ? 'text-success' : 'text-warning';
    }
    return 'text-muted-foreground';
  };

  const WeeklyIcon = weeklyChange !== null && weeklyChange < 0 ? TrendingDown : TrendingUp;

  // Preparar dados para sparkline
  const sparklineData = last7DaysData.map(record => ({
    date: record.date,
    weight: Number(record.weight),
  }));

  // Determinar cor do sparkline baseado na tendência
  const getSparklineColor = () => {
    if (sparklineData.length < 2) return 'hsl(var(--muted-foreground))';
    const first = sparklineData[0].weight;
    const last = sparklineData[sparklineData.length - 1].weight;
    const trend = last - first;
    
    if (config?.goal === 'CUT') {
      return trend <= 0 ? 'hsl(var(--success))' : 'hsl(var(--warning))';
    } else if (config?.goal === 'GANHO') {
      return trend >= 0 ? 'hsl(var(--success))' : 'hsl(var(--warning))';
    }
    return 'hsl(var(--primary))';
  };

  // Custom tooltip para sparkline
  const SparklineTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-popover border rounded-md px-2 py-1 text-xs shadow-md">
          <p className="font-medium">{data.weight.toFixed(1)} kg</p>
          <p className="text-muted-foreground">
            {format(new Date(data.date), "dd/MM", { locale: ptBR })}
          </p>
        </div>
      );
    }
    return null;
  };

  // Sync indicator component
  const SyncIndicator = () => {
    if (!syncInfo.lastSyncedAt && !syncInfo.isOutOfSync) return null;
    
    const syncDate = syncInfo.lastSyncedAt ? new Date(syncInfo.lastSyncedAt) : null;
    const formattedDate = syncDate ? format(syncDate, "dd/MM 'às' HH:mm", { locale: ptBR }) : null;
    const sourceLabel = syncInfo.syncSource === 'evolution' 
      ? 'Evolução' 
      : syncInfo.syncSource === 'bioimpedance'
      ? 'Bioimpedância'
      : 'Manual';
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn(
              "flex items-center gap-1 text-xs px-2 py-0.5 rounded-md cursor-help",
              syncInfo.isOutOfSync 
                ? "bg-warning/10 text-warning" 
                : "bg-muted text-muted-foreground"
            )}>
              {syncInfo.isOutOfSync ? (
                <AlertTriangle className="w-3 h-3" />
              ) : (
                <Clock className="w-3 h-3" />
              )}
              <span>
                {syncInfo.isOutOfSync 
                  ? 'Desatualizado' 
                  : syncDate 
                    ? `Sync: ${format(syncDate, "dd/MM", { locale: ptBR })}`
                    : 'Sincronizado'}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <div className="space-y-1">
              <p className="font-medium">Sincronização de Peso</p>
              <p className="text-muted-foreground text-xs">
                {syncInfo.isOutOfSync ? (
                  <>
                    O peso atual ({config?.current_weight?.toFixed(1)}kg) está diferente 
                    do último registro ({lastRecord?.weight?.toFixed(1)}kg)
                  </>
                ) : (
                  <>
                    {formattedDate 
                      ? `Atualizado via ${sourceLabel} em ${formattedDate}`
                      : 'Peso sincronizado com o último registro'}
                  </>
                )}
              </p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  // Sync button component
  const SyncButton = () => {
    if (!syncInfo.isOutOfSync) return null;
    
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={forceSync}
        disabled={isSyncing}
        className="h-6 px-2 text-xs gap-1"
      >
        {isSyncing ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <RefreshCcw className="w-3 h-3" />
        )}
        Sincronizar
      </Button>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-center h-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      "transition-all duration-300",
      hasLoggedSelectedDate && "border-success/30 bg-success/5"
    )}>
      <CardContent className="py-4">
        <div className="flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Scale className="w-5 h-5 text-primary" />
              <span className="font-medium">Peso Diário</span>
              {hasLoggedSelectedDate && (
                <Badge variant="outline" className="text-success border-success/50 bg-success/10">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Registrado
                </Badge>
              )}
              <SyncIndicator />
              <SyncButton />
            </div>
            {displayDate && (
              <span className="text-sm text-muted-foreground">
                Último: {formatDate(displayDate)}
              </span>
            )}
          </div>

          {/* Main content */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Current weight display */}
            <div className="flex-1 space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl tabular-nums">
                  {currentWeight?.toFixed(1) ?? '--'}
                </span>
                <span className="text-lg text-muted-foreground">kg</span>
              </div>
              
              {/* Stats row */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {weeklyChange !== null && (
                  <div className={cn("flex items-center gap-1", getWeeklyChangeColor())}>
                    <WeeklyIcon className="w-3.5 h-3.5" />
                    <span>
                      {weeklyChange >= 0 ? '+' : ''}{weeklyChange.toFixed(1)} kg/sem
                    </span>
                  </div>
                )}
                {distanceToGoal !== null && config?.target_weight && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Target className="w-3.5 h-3.5" />
                    <span>
                      Meta: {distanceToGoal > 0 ? '+' : ''}{distanceToGoal.toFixed(1)} kg
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Sparkline chart */}
            {sparklineData.length >= 2 && (
              <div className="w-24 h-12 sm:w-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sparklineData}>
                    <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} hide />
                    <RechartsTooltip content={<SparklineTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke={getSparklineColor()}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Input section */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Input
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={weight}
                  onChange={(e) => handleWeightChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-24 text-center pr-7 tabular-nums"
                  placeholder="0.0"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                  kg
                </span>
              </div>
              <Button 
                onClick={handleSave}
                disabled={isSaving || !weight || parseFloat(weight) <= 0}
                size="sm"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Salvar'
                )}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
