import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { AppHeader } from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BodyReportUpload } from '@/components/BodyReportUpload';
import { ExtractedDataReview } from '@/components/ExtractedDataReview';
import { EvolutionComparison } from '@/components/EvolutionComparison';
import { AIAnalysisCard } from '@/components/AIAnalysisCard';
import { PhotoComparisonCard } from '@/components/PhotoComparisonCard';
import { EnhancedTooltip, ChartStatsOverlay } from '@/components/charts';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  AreaChart, 
  Area,
  ReferenceLine,
  LabelList
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { 
  Activity, 
  Upload, 
  TrendingUp, 
  TrendingDown, 
  Droplets, 
  Flame, 
  Heart, 
  Scale, 
  Trash2, 
  Plus,
  FileText,
  Loader2,
  Target
} from 'lucide-react';

interface BodyEvolution {
  id: string;
  date: string;
  weight: number;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  skeletal_muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
  report_source: string | null;
  report_file_path: string | null;
  notes: string | null;
}

interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

function MetricCard({ 
  title, 
  value, 
  unit, 
  icon: Icon, 
  trend, 
  colorClass = 'from-primary to-primary/80' 
}: { 
  title: string; 
  value: number | null; 
  unit: string; 
  icon: React.ElementType; 
  trend?: number | null;
  colorClass?: string;
}) {
  if (value === null) return null;
  
  const TrendIcon = trend && trend > 0 ? TrendingUp : trend && trend < 0 ? TrendingDown : null;
  
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold">{value}</span>
              <span className="text-sm text-muted-foreground">{unit}</span>
            </div>
            {trend !== null && trend !== undefined && TrendIcon && (
              <div className={`flex items-center gap-1 text-xs ${trend > 0 ? 'text-success' : 'text-destructive'}`}>
                <TrendIcon className="w-3 h-3" />
                <span>{trend > 0 ? '+' : ''}{trend.toFixed(1)}</span>
              </div>
            )}
          </div>
          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorClass} flex items-center justify-center`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Bioimpedance() {
  const { user, loading: authLoading } = useAuth();
  const { config, syncCurrentWeight } = useUserConfiguration();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<'upload' | 'review'>('upload');
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['body-evolution', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('body_evolution')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: true });
      
      if (error) throw error;
      return data as BodyEvolution[];
    },
    enabled: !!user?.id,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: ExtractedData) => {
      if (!user?.id || !data.weight) throw new Error('Dados inválidos');
      
      const recordDate = data.date || format(new Date(), 'yyyy-MM-dd');
      
      const { error } = await supabase
        .from('body_evolution')
        .insert({
          user_id: user.id,
          date: recordDate,
          weight: data.weight,
          body_fat_percentage: data.body_fat_percentage,
          skeletal_muscle_mass: data.skeletal_muscle_mass,
          muscle_mass: data.muscle_mass,
          body_water: data.body_water,
          protein_mass: data.protein_mass,
          mineral_mass: data.mineral_mass,
          bmi: data.bmi,
          bmr: data.bmr,
          visceral_fat_level: data.visceral_fat_level,
          inbody_score: data.inbody_score,
          report_source: data.report_source,
          report_file_path: filePath,
        });
      
      if (error) throw error;
      
      return { weight: data.weight, date: recordDate };
    },
    onSuccess: async (result) => {
      queryClient.invalidateQueries({ queryKey: ['body-evolution'] });
      
      // Sync current weight in config
      if (result) {
        await syncCurrentWeight(result.weight, result.date, 'bioimpedance');
      }
      
      toast.success('Exame salvo com sucesso!');
      resetDialog();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Erro ao salvar');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('body_evolution')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body-evolution'] });
      toast.success('Registro excluído');
    },
    onError: () => {
      toast.error('Erro ao excluir');
    },
  });

  const resetDialog = () => {
    setDialogOpen(false);
    setUploadStep('upload');
    setExtractedData(null);
    setFilePath(null);
    setValidationWarnings([]);
  };

  const handleDataExtracted = (data: ExtractedData, path: string, warnings?: string[]) => {
    setExtractedData(data);
    setFilePath(path);
    setValidationWarnings(warnings || []);
    setUploadStep('review');
  };

  // Prepare chart data
  const chartData = records.map(r => ({
    date: format(parseISO(r.date), 'dd/MM', { locale: ptBR }),
    fullDate: r.date,
    peso: r.weight,
    gordura: r.body_fat_percentage,
    musculo: r.muscle_mass || r.skeletal_muscle_mass,
    agua: r.body_water,
    proteina: r.protein_mass,
    score: r.inbody_score,
  }));

  // Calculate chart statistics
  const chartStats = useMemo(() => {
    if (records.length < 1) return null;
    
    const first = records[0];
    const last = records[records.length - 1];
    
    const weightChange = last.weight - first.weight;
    const weightChangePct = (weightChange / first.weight) * 100;
    
    const fatFirst = first.body_fat_percentage;
    const fatLast = last.body_fat_percentage;
    const fatChange = fatFirst && fatLast ? fatLast - fatFirst : null;
    
    const muscleFirst = first.muscle_mass || first.skeletal_muscle_mass;
    const muscleLast = last.muscle_mass || last.skeletal_muscle_mass;
    const muscleChange = muscleFirst && muscleLast ? muscleLast - muscleFirst : null;
    
    return {
      weight: {
        first: first.weight,
        last: last.weight,
        change: weightChange,
        changePct: weightChangePct,
      },
      fat: fatFirst && fatLast ? {
        first: fatFirst,
        last: fatLast,
        change: fatChange,
      } : null,
      muscle: muscleFirst && muscleLast ? {
        first: muscleFirst,
        last: muscleLast,
        change: muscleChange,
      } : null,
    };
  }, [records]);

  // Get latest and previous records for trends
  const latestRecord = records.length > 0 ? records[records.length - 1] : null;
  const previousRecord = records.length > 1 ? records[records.length - 2] : null;

  const getTrend = (current: number | null, previous: number | null) => {
    if (current === null || previous === null) return null;
    return current - previous;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl tracking-wide">Bioimpedância</h1>
            <p className="text-muted-foreground">Acompanhe a composição corporal detalhada</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary glow-primary">
                <Plus className="w-4 h-4 mr-2" />
                Novo Exame
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">
                  {uploadStep === 'upload' ? 'Upload de Relatório' : 'Revisar Dados'}
                </DialogTitle>
              </DialogHeader>
              
              {uploadStep === 'upload' && (
                <BodyReportUpload 
                  onDataExtracted={handleDataExtracted}
                  onCancel={resetDialog}
                />
              )}
              
              {uploadStep === 'review' && extractedData && (
                <ExtractedDataReview
                  data={extractedData}
                  validationWarnings={validationWarnings}
                  onConfirm={(data) => saveMutation.mutate(data)}
                  onCancel={() => setUploadStep('upload')}
                  saving={saveMutation.isPending}
                />
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* Metrics Cards */}
        {latestRecord && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <MetricCard
              title="InBody Score"
              value={latestRecord.inbody_score}
              unit="/100"
              icon={Activity}
              trend={getTrend(latestRecord.inbody_score, previousRecord?.inbody_score ?? null)}
              colorClass="from-primary to-primary/80"
            />
            <MetricCard
              title="Peso"
              value={latestRecord.weight}
              unit="kg"
              icon={Scale}
              trend={getTrend(latestRecord.weight, previousRecord?.weight ?? null)}
              colorClass="from-secondary to-secondary/80"
            />
            <MetricCard
              title="Gordura"
              value={latestRecord.body_fat_percentage}
              unit="%"
              icon={Flame}
              trend={getTrend(latestRecord.body_fat_percentage, previousRecord?.body_fat_percentage ?? null)}
              colorClass="from-destructive to-destructive/80"
            />
            <MetricCard
              title="Massa Muscular"
              value={latestRecord.muscle_mass || latestRecord.skeletal_muscle_mass}
              unit="kg"
              icon={TrendingUp}
              trend={getTrend(
                latestRecord.muscle_mass || latestRecord.skeletal_muscle_mass, 
                (previousRecord?.muscle_mass || previousRecord?.skeletal_muscle_mass) ?? null
              )}
              colorClass="from-accent to-accent/80"
            />
            <MetricCard
              title="Água Corporal"
              value={latestRecord.body_water}
              unit="L"
              icon={Droplets}
              trend={getTrend(latestRecord.body_water, previousRecord?.body_water ?? null)}
              colorClass="from-blue-500 to-blue-600"
            />
            <MetricCard
              title="TMB"
              value={latestRecord.bmr}
              unit="kcal"
              icon={Heart}
              trend={getTrend(latestRecord.bmr, previousRecord?.bmr ?? null)}
              colorClass="from-pink-500 to-pink-600"
            />
          </div>
        )}

        {/* AI Analysis Section */}
        {records.length >= 2 && (
          <AIAnalysisCard 
            records={records.map(r => ({
              id: r.id,
              date: r.date,
              weight: r.weight,
              body_fat_percentage: r.body_fat_percentage,
              muscle_mass: r.muscle_mass || r.skeletal_muscle_mass,
              body_water: r.body_water,
              protein: r.protein_mass,
              bone_mass: r.mineral_mass,
              bmr: r.bmr,
              metabolic_age: null,
              visceral_fat: r.visceral_fat_level,
              inbody_score: r.inbody_score,
              source: r.report_source
            }))}
            goals={{
              phase: config?.goal,
              target_weight: config?.target_weight ?? undefined,
              target_body_fat: config?.target_body_fat ?? undefined,
              goal_deadline: config?.goal_deadline ?? undefined
            }}
          />
        )}

        {/* Charts Section */}
        {records.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Target className="w-5 h-5 text-primary" />
                    Evolução
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {records.length} registros • {records[0] && records[records.length - 1] && 
                      `${format(parseISO(records[0].date), 'dd/MM', { locale: ptBR })} - ${format(parseISO(records[records.length - 1].date), 'dd/MM', { locale: ptBR })}`
                    }
                  </p>
                </div>
                
                {/* Stats overlay */}
                {chartStats && (
                  <ChartStatsOverlay
                    stats={[
                      { label: 'Inicial', value: chartStats.weight.first, unit: 'kg' },
                      { label: 'Atual', value: chartStats.weight.last, unit: 'kg', highlight: true },
                    ]}
                    change={{
                      value: chartStats.weight.change,
                      percentage: chartStats.weight.changePct,
                      isPositiveGood: config?.goal === 'GANHO',
                    }}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="composition" className="space-y-4">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="composition">Composição</TabsTrigger>
                  <TabsTrigger value="muscle">Músculo</TabsTrigger>
                  <TabsTrigger value="water">Água/Proteína</TabsTrigger>
                  <TabsTrigger value="score">Score</TabsTrigger>
                </TabsList>
                
                <TabsContent value="composition" className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pesoGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="gorduraGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis 
                        dataKey="date" 
                        className="text-xs" 
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis 
                        className="text-xs" 
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        tickFormatter={(v) => `${v}`}
                      />
                      <Tooltip 
                        content={(props) => (
                          <EnhancedTooltip 
                            {...props} 
                            data={chartData}
                            valueFormatter={(v, key) => 
                              key === 'gordura' ? `${v?.toFixed(1)}%` : `${v?.toFixed(1)} kg`
                            }
                          />
                        )}
                      />
                      <Legend />
                      
                      {/* Target weight reference line */}
                      {config?.target_weight && (
                        <ReferenceLine 
                          y={config.target_weight} 
                          stroke="hsl(var(--success))"
                          strokeDasharray="8 4"
                          strokeWidth={2}
                          label={{ 
                            value: `Meta: ${config.target_weight}kg`, 
                            position: 'right',
                            fill: 'hsl(var(--success))',
                            fontSize: 10,
                          }}
                        />
                      )}
                      
                      <Area 
                        type="monotone" 
                        dataKey="peso" 
                        name="Peso (kg)" 
                        stroke="hsl(var(--primary))" 
                        fill="url(#pesoGradient)"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(var(--primary))', r: 3 }}
                        activeDot={{ r: 6, stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                      >
                        <LabelList 
                          dataKey="peso" 
                          position="top" 
                          fontSize={10}
                          fill="hsl(var(--foreground))"
                          formatter={(value: number, index: number) => {
                            if (index === 0 || index === chartData.length - 1) {
                              return `${value}kg`;
                            }
                            return '';
                          }}
                        />
                      </Area>
                      <Area 
                        type="monotone" 
                        dataKey="gordura" 
                        name="Gordura (%)" 
                        stroke="hsl(var(--destructive))" 
                        fill="url(#gorduraGradient)"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(var(--destructive))', r: 3 }}
                        activeDot={{ r: 6, stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </TabsContent>
                
                <TabsContent value="muscle" className="space-y-4">
                  {/* Muscle stats */}
                  {chartStats?.muscle && (
                    <div className="flex justify-center">
                      <ChartStatsOverlay
                        stats={[
                          { label: 'Inicial', value: chartStats.muscle.first, unit: 'kg' },
                          { label: 'Atual', value: chartStats.muscle.last, unit: 'kg', highlight: true },
                        ]}
                        change={{
                          value: chartStats.muscle.change || 0,
                          isPositiveGood: true,
                        }}
                      />
                    </div>
                  )}
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis 
                          dataKey="date" 
                          className="text-xs"
                          tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        />
                        <YAxis 
                          className="text-xs"
                          tick={{ fill: 'hsl(var(--muted-foreground))' }}
                          tickFormatter={(v) => `${v}kg`}
                        />
                        <Tooltip 
                          content={(props) => (
                            <EnhancedTooltip 
                              {...props} 
                              data={chartData}
                              valueFormatter={(v) => `${v?.toFixed(1)} kg`}
                            />
                          )}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="musculo" 
                          name="Massa Muscular (kg)" 
                          stroke="hsl(var(--accent))" 
                          strokeWidth={3}
                          dot={{ fill: 'hsl(var(--accent))', r: 4, strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                          activeDot={{ r: 7, stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                        >
                          <LabelList 
                            dataKey="musculo" 
                            position="top" 
                            fontSize={10}
                            fill="hsl(var(--foreground))"
                            formatter={(value: number, index: number) => {
                              if (index === 0 || index === chartData.length - 1) {
                                return `${value?.toFixed(1)}kg`;
                              }
                              return '';
                            }}
                          />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>
                
                <TabsContent value="water" className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis 
                        dataKey="date" 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <Tooltip 
                        content={(props) => (
                          <EnhancedTooltip 
                            {...props} 
                            data={chartData}
                            valueFormatter={(v, key) => 
                              key === 'agua' ? `${v?.toFixed(1)} L` : `${v?.toFixed(1)} kg`
                            }
                          />
                        )}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="agua" 
                        name="Água (L)" 
                        stroke="#3b82f6" 
                        strokeWidth={3}
                        dot={{ fill: '#3b82f6', r: 4, strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                        activeDot={{ r: 7 }}
                      >
                        <LabelList 
                          dataKey="agua" 
                          position="top" 
                          fontSize={10}
                          fill="hsl(var(--foreground))"
                          formatter={(value: number, index: number) => {
                            if (index === 0 || index === chartData.length - 1) {
                              return `${value?.toFixed(1)}L`;
                            }
                            return '';
                          }}
                        />
                      </Line>
                      <Line 
                        type="monotone" 
                        dataKey="proteina" 
                        name="Proteína (kg)" 
                        stroke="hsl(var(--protein))" 
                        strokeWidth={3}
                        dot={{ fill: 'hsl(var(--protein))', r: 4, strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </TabsContent>
                
                <TabsContent value="score" className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis 
                        dataKey="date" 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis 
                        domain={[0, 100]} 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        tickFormatter={(v) => `${v}`}
                      />
                      <Tooltip 
                        content={(props) => (
                          <EnhancedTooltip 
                            {...props} 
                            data={chartData}
                            valueFormatter={(v) => `${v?.toFixed(0)}/100`}
                          />
                        )}
                      />
                      <Legend />
                      
                      {/* Reference lines for score zones */}
                      <ReferenceLine 
                        y={70} 
                        stroke="hsl(var(--warning))"
                        strokeDasharray="4 4"
                        label={{ 
                          value: 'Bom', 
                          position: 'right',
                          fill: 'hsl(var(--warning))',
                          fontSize: 10,
                        }}
                      />
                      <ReferenceLine 
                        y={85} 
                        stroke="hsl(var(--success))"
                        strokeDasharray="4 4"
                        label={{ 
                          value: 'Excelente', 
                          position: 'right',
                          fill: 'hsl(var(--success))',
                          fontSize: 10,
                        }}
                      />
                      
                      <Area 
                        type="monotone" 
                        dataKey="score" 
                        name="InBody Score" 
                        stroke="hsl(var(--primary))" 
                        fill="url(#scoreGradient)" 
                        strokeWidth={3}
                        dot={{ fill: 'hsl(var(--primary))', r: 4, strokeWidth: 2, stroke: 'hsl(var(--background))' }}
                        activeDot={{ r: 7 }}
                      >
                        <LabelList 
                          dataKey="score" 
                          position="top" 
                          fontSize={11}
                          fontWeight={600}
                          fill="hsl(var(--foreground))"
                          formatter={(value: number, index: number) => {
                            if (index === 0 || index === chartData.length - 1) {
                              return value?.toFixed(0);
                            }
                            return '';
                          }}
                        />
                      </Area>
                    </AreaChart>
                  </ResponsiveContainer>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Photo Comparison Section */}
        <PhotoComparisonCard 
          bodyEvolutionRecords={records.map(r => ({
            date: r.date,
            weight: r.weight,
            body_fat_percentage: r.body_fat_percentage,
            muscle_mass: r.muscle_mass,
          }))}
        />

        {/* Comparison Section */}
        <EvolutionComparison records={records} />

        {/* History Table */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Histórico de Exames
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-8">
                <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Nenhum exame registrado</p>
                <p className="text-sm text-muted-foreground">
                  Faça upload do seu primeiro relatório de bioimpedância
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Fonte</TableHead>
                      <TableHead className="text-right">Peso</TableHead>
                      <TableHead className="text-right">Gordura</TableHead>
                      <TableHead className="text-right">Músculo</TableHead>
                      <TableHead className="text-right">Score</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...records].reverse().map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">
                          {format(parseISO(record.date), 'dd/MM/yyyy', { locale: ptBR })}
                        </TableCell>
                        <TableCell>
                          {record.report_source ? (
                            <Badge variant="secondary">{record.report_source}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{record.weight} kg</TableCell>
                        <TableCell className="text-right">
                          {record.body_fat_percentage ? `${record.body_fat_percentage}%` : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {record.muscle_mass || record.skeletal_muscle_mass 
                            ? `${record.muscle_mass || record.skeletal_muscle_mass} kg` 
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {record.inbody_score ?? '-'}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteMutation.mutate(record.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
