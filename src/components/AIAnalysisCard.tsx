import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { 
  Sparkles, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  CheckCircle2,
  AlertCircle,
  Info,
  Lightbulb,
  Droplets,
  Target,
  Clock,
  Calendar
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type ComparisonMode = 'recent' | 'historic';

interface BodyRecord {
  id: string;
  date: string;
  weight: number | null;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein: number | null;
  bone_mass: number | null;
  bmr: number | null;
  metabolic_age: number | null;
  visceral_fat: number | null;
  inbody_score: number | null;
  source: string | null;
}

interface UserGoals {
  phase?: string;
  target_weight?: number;
  target_body_fat?: number;
  goal_deadline?: string;
}

interface AnalysisResult {
  summary: string;
  highlights: Array<{ type: 'positive' | 'warning' | 'neutral'; text: string }>;
  bodyComposition: {
    fatTrend: 'improving' | 'stable' | 'declining';
    fatAnalysis: string;
    muscleTrend: 'improving' | 'stable' | 'declining';
    muscleAnalysis: string;
    hydrationStatus: string;
  };
  goalProgress: {
    onTrack: boolean;
    progressPercentage?: number;
    projectedDate?: string;
    analysis: string;
  };
  recommendations: string[];
}

interface AIAnalysisCardProps {
  records: BodyRecord[];
  goals: UserGoals;
}

const CACHE_KEY = 'bioimpedance_ai_analysis';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

const getCacheKey = (mode: ComparisonMode) => `${CACHE_KEY}_${mode}`;

export function AIAnalysisCard({ records, goals }: AIAnalysisCardProps) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('recent');

  // Check cache when mode changes or on mount
  useEffect(() => {
    const cached = sessionStorage.getItem(getCacheKey(comparisonMode));
    if (cached) {
      try {
        const { data, timestamp, recordCount } = JSON.parse(cached);
        const isExpired = Date.now() - timestamp > CACHE_DURATION;
        const recordsChanged = recordCount !== records.length;
        
        if (!isExpired && !recordsChanged) {
          setAnalysis(data);
        } else {
          setAnalysis(null);
          sessionStorage.removeItem(getCacheKey(comparisonMode));
        }
      } catch {
        sessionStorage.removeItem(getCacheKey(comparisonMode));
        setAnalysis(null);
      }
    } else {
      setAnalysis(null);
    }
  }, [records.length, comparisonMode]);

  const generateAnalysis = async () => {
    if (records.length < 2) {
      toast.error('Necessário pelo menos 2 exames para gerar análise');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('analyze-evolution', {
        body: { records, goals, comparisonMode }
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setAnalysis(data.analysis);
      
      // Cache the result with mode-specific key
      sessionStorage.setItem(getCacheKey(comparisonMode), JSON.stringify({
        data: data.analysis,
        timestamp: Date.now(),
        recordCount: records.length
      }));

      toast.success('Análise gerada com sucesso!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao gerar análise';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'declining':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendColor = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return 'text-green-600 dark:text-green-400';
      case 'declining':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-muted-foreground';
    }
  };

  const getHighlightIcon = (type: 'positive' | 'warning' | 'neutral') => {
    switch (type) {
      case 'positive':
        return <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500 shrink-0" />;
      default:
        return <Info className="h-4 w-4 text-blue-500 shrink-0" />;
    }
  };

  const canGenerate = records.length >= 2;

  if (loading) {
    return (
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            Gerando Análise Inteligente...
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-20 w-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-3/4" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Comparison mode toggle component
  const ComparisonModeToggle = () => (
    <ToggleGroup 
      type="single" 
      value={comparisonMode} 
      onValueChange={(v) => v && setComparisonMode(v as ComparisonMode)}
      className="bg-muted/50 p-0.5 rounded-md"
    >
      <ToggleGroupItem 
        value="recent" 
        size="sm"
        className="gap-1.5 text-xs data-[state=on]:bg-background data-[state=on]:shadow-sm px-2.5"
        title="Compara com o exame anterior"
      >
        <Clock className="h-3 w-3" />
        Vs Anterior
      </ToggleGroupItem>
      <ToggleGroupItem 
        value="historic" 
        size="sm"
        className="gap-1.5 text-xs data-[state=on]:bg-background data-[state=on]:shadow-sm px-2.5"
        title="Compara com o primeiro exame"
      >
        <Calendar className="h-3 w-3" />
        Vs Primeiro
      </ToggleGroupItem>
    </ToggleGroup>
  );

  if (!analysis) {
    return (
      <Card className="border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Análise Inteligente
            </CardTitle>
            {canGenerate && <ComparisonModeToggle />}
          </div>
        </CardHeader>
        <CardContent className="text-center py-6">
          <p className="text-muted-foreground mb-4">
            {canGenerate 
              ? `Gere insights personalizados comparando ${comparisonMode === 'recent' ? 'com o exame anterior' : 'com o primeiro exame'}.`
              : 'Adicione pelo menos 2 exames para gerar análise inteligente.'
            }
          </p>
          <Button 
            onClick={generateAnalysis} 
            disabled={!canGenerate}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            Gerar Análise
          </Button>
          {error && (
            <p className="text-destructive text-sm mt-3">{error}</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Análise Inteligente
          </CardTitle>
          <div className="flex items-center gap-2">
            <ComparisonModeToggle />
            <Button 
              variant="ghost" 
              size="icon"
              onClick={generateAnalysis}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Atualizar análise"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Summary */}
        <div className="bg-background/60 rounded-lg p-4 border">
          <p className="text-foreground leading-relaxed">{analysis.summary}</p>
        </div>

        {/* Highlights */}
        <div className="space-y-2">
          {analysis.highlights.map((highlight, index) => (
            <div 
              key={index} 
              className="flex items-start gap-2 text-sm"
            >
              {getHighlightIcon(highlight.type)}
              <span>{highlight.text}</span>
            </div>
          ))}
        </div>

        {/* Body Composition Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Fat */}
          <div className="bg-background/60 rounded-lg p-3 border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Gordura</span>
              <Badge variant="outline" className={`gap-1 ${getTrendColor(analysis.bodyComposition.fatTrend)}`}>
                {getTrendIcon(analysis.bodyComposition.fatTrend)}
                {analysis.bodyComposition.fatTrend === 'improving' ? 'Reduzindo' : 
                 analysis.bodyComposition.fatTrend === 'declining' ? 'Aumentando' : 'Estável'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{analysis.bodyComposition.fatAnalysis}</p>
          </div>

          {/* Muscle */}
          <div className="bg-background/60 rounded-lg p-3 border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Músculo</span>
              <Badge variant="outline" className={`gap-1 ${getTrendColor(analysis.bodyComposition.muscleTrend)}`}>
                {getTrendIcon(analysis.bodyComposition.muscleTrend)}
                {analysis.bodyComposition.muscleTrend === 'improving' ? 'Aumentando' : 
                 analysis.bodyComposition.muscleTrend === 'declining' ? 'Reduzindo' : 'Estável'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{analysis.bodyComposition.muscleAnalysis}</p>
          </div>

          {/* Hydration */}
          <div className="bg-background/60 rounded-lg p-3 border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Hidratação</span>
              <Droplets className="h-4 w-4 text-blue-500" />
            </div>
            <p className="text-xs text-muted-foreground">{analysis.bodyComposition.hydrationStatus}</p>
          </div>
        </div>

        {/* Goal Progress */}
        <div className="bg-background/60 rounded-lg p-4 border space-y-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            <span className="font-medium">Progresso da Meta</span>
            <Badge 
              variant={analysis.goalProgress.onTrack ? 'default' : 'secondary'}
              className="ml-auto"
            >
              {analysis.goalProgress.onTrack ? 'No caminho' : 'Precisa ajustar'}
            </Badge>
          </div>
          
          {analysis.goalProgress.progressPercentage !== undefined && (
            <div className="space-y-1.5">
              <Progress value={analysis.goalProgress.progressPercentage} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{analysis.goalProgress.progressPercentage}% concluído</span>
                {analysis.goalProgress.projectedDate && (
                  <span>Previsão: {analysis.goalProgress.projectedDate}</span>
                )}
              </div>
            </div>
          )}
          
          <p className="text-sm text-muted-foreground">{analysis.goalProgress.analysis}</p>
        </div>

        {/* Recommendations */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-yellow-500" />
            <span className="font-medium">Recomendações</span>
          </div>
          <ul className="space-y-2">
            {analysis.recommendations.map((rec, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <span className="text-primary font-medium">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
