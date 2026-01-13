import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Target } from 'lucide-react';
import type { BodyEvolution, ChartDataPoint, ChartStats } from './types';

interface BioimpedanceChartsProps {
  records: BodyEvolution[];
  chartData: ChartDataPoint[];
  chartStats: ChartStats | null;
  targetWeight?: number | null;
  goal?: string | null;
}

export function BioimpedanceCharts({ 
  records, 
  chartData, 
  chartStats, 
  targetWeight,
  goal 
}: BioimpedanceChartsProps) {
  return (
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
          
          {chartStats && (
            <ChartStatsOverlay
              stats={[
                { label: 'Inicial', value: chartStats.weight.first, unit: 'kg' },
                { label: 'Atual', value: chartStats.weight.last, unit: 'kg', highlight: true },
              ]}
              change={{
                value: chartStats.weight.change,
                percentage: chartStats.weight.changePct,
                isPositiveGood: goal === 'GANHO',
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
                
                {targetWeight && (
                  <ReferenceLine 
                    y={targetWeight} 
                    stroke="hsl(var(--success))"
                    strokeDasharray="8 4"
                    strokeWidth={2}
                    label={{ 
                      value: `Meta: ${targetWeight}kg`, 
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
  );
}
