import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeftRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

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
}

interface EvolutionComparisonProps {
  records: BodyEvolution[];
}

interface MetricRowProps {
  label: string;
  value1: number | null;
  value2: number | null;
  unit: string;
  inverseColors?: boolean; // For metrics where lower is better (body fat, visceral fat)
}

function MetricRow({ label, value1, value2, unit, inverseColors = false }: MetricRowProps) {
  if (value1 === null && value2 === null) return null;

  const diff = value1 !== null && value2 !== null ? value2 - value1 : null;
  const isPositive = diff !== null && diff > 0;
  const isNegative = diff !== null && diff < 0;
  
  // For inverse metrics, positive change is bad, negative is good
  const colorClass = diff === null || diff === 0
    ? 'text-muted-foreground'
    : inverseColors
      ? isPositive ? 'text-destructive' : 'text-success'
      : isPositive ? 'text-success' : 'text-destructive';

  const Icon = diff === null || diff === 0 
    ? Minus 
    : isPositive 
      ? TrendingUp 
      : TrendingDown;

  return (
    <div className="grid grid-cols-4 gap-4 py-3 border-b border-muted last:border-0">
      <div className="font-medium text-sm">{label}</div>
      <div className="text-center text-sm">
        {value1 !== null ? `${value1}${unit}` : '-'}
      </div>
      <div className="text-center text-sm">
        {value2 !== null ? `${value2}${unit}` : '-'}
      </div>
      <div className={cn('text-center text-sm flex items-center justify-center gap-1', colorClass)}>
        {diff !== null ? (
          <>
            <Icon className="w-3 h-3" />
            {diff > 0 ? '+' : ''}{diff.toFixed(1)}{unit}
          </>
        ) : '-'}
      </div>
    </div>
  );
}

export function EvolutionComparison({ records }: EvolutionComparisonProps) {
  const [date1, setDate1] = useState<string>(records.length > 1 ? records[0].date : '');
  const [date2, setDate2] = useState<string>(records.length > 1 ? records[records.length - 1].date : '');

  if (records.length < 2) {
    return (
      <Card className="border-muted">
        <CardContent className="py-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <ArrowLeftRight className="w-5 h-5" />
            <div>
              <p className="font-medium">Dados insuficientes</p>
              <p className="text-sm">
                Registre pelo menos 2 medições para comparar a evolução.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const record1 = records.find(r => r.date === date1);
  const record2 = records.find(r => r.date === date2);

  const formatDateLabel = (dateStr: string) => {
    return format(new Date(dateStr), "dd/MM/yyyy", { locale: ptBR });
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <ArrowLeftRight className="w-5 h-5 text-primary" />
          Comparar Evolução
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Date Selectors */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Data Inicial</label>
            <Select value={date1} onValueChange={setDate1}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {records.map((r) => (
                  <SelectItem key={r.id} value={r.date}>
                    {formatDateLabel(r.date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Data Final</label>
            <Select value={date2} onValueChange={setDate2}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {records.map((r) => (
                  <SelectItem key={r.id} value={r.date}>
                    {formatDateLabel(r.date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Comparison Table */}
        {record1 && record2 && (
          <div className="rounded-lg border">
            {/* Header */}
            <div className="grid grid-cols-4 gap-4 p-3 bg-muted/50 text-sm font-medium border-b">
              <div>Indicador</div>
              <div className="text-center">{formatDateLabel(date1)}</div>
              <div className="text-center">{formatDateLabel(date2)}</div>
              <div className="text-center">Diferença</div>
            </div>
            
            {/* Metrics */}
            <div className="p-3">
              <MetricRow
                label="Peso"
                value1={record1.weight}
                value2={record2.weight}
                unit=" kg"
              />
              <MetricRow
                label="Gordura (%)"
                value1={record1.body_fat_percentage}
                value2={record2.body_fat_percentage}
                unit="%"
                inverseColors
              />
              <MetricRow
                label="Massa Muscular"
                value1={record1.muscle_mass || record1.skeletal_muscle_mass}
                value2={record2.muscle_mass || record2.skeletal_muscle_mass}
                unit=" kg"
              />
              <MetricRow
                label="M. Esquelética"
                value1={record1.skeletal_muscle_mass}
                value2={record2.skeletal_muscle_mass}
                unit=" kg"
              />
              <MetricRow
                label="Água Corporal"
                value1={record1.body_water}
                value2={record2.body_water}
                unit=" L"
              />
              <MetricRow
                label="Massa Proteica"
                value1={record1.protein_mass}
                value2={record2.protein_mass}
                unit=" kg"
              />
              <MetricRow
                label="Massa Mineral"
                value1={record1.mineral_mass}
                value2={record2.mineral_mass}
                unit=" kg"
              />
              <MetricRow
                label="IMC"
                value1={record1.bmi}
                value2={record2.bmi}
                unit=""
              />
              <MetricRow
                label="Taxa Metabólica"
                value1={record1.bmr}
                value2={record2.bmr}
                unit=" kcal"
              />
              <MetricRow
                label="Gordura Visceral"
                value1={record1.visceral_fat_level}
                value2={record2.visceral_fat_level}
                unit=""
                inverseColors
              />
              <MetricRow
                label="Score InBody"
                value1={record1.inbody_score}
                value2={record2.inbody_score}
                unit=""
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
