import { useState } from 'react';
import { 
  Sparkles, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  Eye,
  Activity,
  Droplets,
  PersonStanding
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';

const log = createLogger('PhotoAIAnalysis');

interface VisibleChange {
  area: string;
  change: 'improved' | 'same' | 'declined';
  description: string;
}

interface AnalysisResult {
  overallAssessment: string;
  visibleChanges: VisibleChange[];
  muscleDefinition: {
    trend: 'improving' | 'stable' | 'declining';
    details: string;
  };
  bodyFatDistribution: {
    trend: 'improving' | 'stable' | 'declining';
    details: string;
  };
  postureAnalysis: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  tips: string[];
}

interface PhotoAIAnalysisProps {
  beforeImageUrl: string;
  afterImageUrl: string;
  photoType: string;
  beforeData?: {
    date: string;
    weight: number;
    body_fat_percentage: number | null;
    muscle_mass: number | null;
  };
  afterData?: {
    date: string;
    weight: number;
    body_fat_percentage: number | null;
    muscle_mass: number | null;
  };
}

// Helper to convert image URL to base64
async function imageUrlToBase64(url: string): Promise<string> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function PhotoAIAnalysis({
  beforeImageUrl,
  afterImageUrl,
  photoType,
  beforeData,
  afterData,
}: PhotoAIAnalysisProps) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzePhotos = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Convert images to base64
      const [beforeImage, afterImage] = await Promise.all([
        imageUrlToBase64(beforeImageUrl),
        imageUrlToBase64(afterImageUrl),
      ]);

      const { data, error: fnError } = await supabase.functions.invoke('analyze-photos', {
        body: {
          beforeImage,
          afterImage,
          photoType,
          beforeData,
          afterData,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setAnalysis(data.analysis);
      toast.success('Análise concluída!');
    } catch (err) {
      log.error('Error analyzing photos:', err);
      const message = err instanceof Error ? err.message : 'Erro ao analisar fotos';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'stable':
        return <Minus className="h-4 w-4 text-yellow-500" />;
      case 'declining':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
    }
  };

  const getTrendLabel = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return 'Melhorando';
      case 'stable':
        return 'Estável';
      case 'declining':
        return 'Em declínio';
    }
  };

  const getTrendColor = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'stable':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'declining':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    }
  };

  const getChangeIcon = (change: 'improved' | 'same' | 'declined') => {
    switch (change) {
      case 'improved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'same':
        return <Minus className="h-4 w-4 text-yellow-500" />;
      case 'declined':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getChangeColor = (change: 'improved' | 'same' | 'declined') => {
    switch (change) {
      case 'improved':
        return 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950';
      case 'same':
        return 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950';
      case 'declined':
        return 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950';
    }
  };

  const getConfidenceBadge = (level: 'high' | 'medium' | 'low') => {
    switch (level) {
      case 'high':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Alta confiança</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Média confiança</Badge>;
      case 'low':
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Baixa confiança</Badge>;
    }
  };

  // Show initial state or analysis button
  if (!analysis && !isLoading) {
    return (
      <Card className="mt-4">
        <CardContent className="py-6">
          <div className="text-center">
            <Sparkles className="h-10 w-10 mx-auto mb-3 text-primary opacity-70" />
            <h3 className="font-semibold mb-2">Análise Visual por IA</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Use inteligência artificial para identificar mudanças visuais na composição corporal entre as duas fotos.
            </p>
            <Button onClick={analyzePhotos} disabled={isLoading}>
              <Sparkles className="h-4 w-4 mr-2" />
              Analisar com IA
            </Button>
            {error && (
              <p className="text-sm text-destructive mt-3">{error}</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 animate-pulse" />
            Analisando fotos...
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-16" />
        </CardContent>
      </Card>
    );
  }

  // Analysis results
  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Análise Visual por IA
        </CardTitle>
        <div className="flex items-center gap-2">
          {analysis && getConfidenceBadge(analysis.confidenceLevel)}
          <Button variant="outline" size="sm" onClick={analyzePhotos} disabled={isLoading}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {analysis && (
          <>
            {/* Overall Assessment */}
            <div className="p-4 rounded-lg bg-muted/50 border">
              <div className="flex items-start gap-3">
                <Eye className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <p className="text-sm leading-relaxed">{analysis.overallAssessment}</p>
              </div>
            </div>

            {/* Visible Changes by Area */}
            {analysis.visibleChanges.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Mudanças por Área
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {analysis.visibleChanges.map((change, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border ${getChangeColor(change.change)}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{change.area}</span>
                        {getChangeIcon(change.change)}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {change.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Muscle Definition & Body Fat */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Muscle Definition */}
              <div className="p-4 rounded-lg border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Definição Muscular
                  </h4>
                  <Badge className={getTrendColor(analysis.muscleDefinition.trend)}>
                    {getTrendIcon(analysis.muscleDefinition.trend)}
                    <span className="ml-1">{getTrendLabel(analysis.muscleDefinition.trend)}</span>
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {analysis.muscleDefinition.details}
                </p>
              </div>

              {/* Body Fat Distribution */}
              <div className="p-4 rounded-lg border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Droplets className="h-4 w-4" />
                    Gordura Corporal
                  </h4>
                  <Badge className={getTrendColor(analysis.bodyFatDistribution.trend)}>
                    {getTrendIcon(analysis.bodyFatDistribution.trend)}
                    <span className="ml-1">{getTrendLabel(analysis.bodyFatDistribution.trend)}</span>
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {analysis.bodyFatDistribution.details}
                </p>
              </div>
            </div>

            {/* Posture Analysis */}
            <div className="p-4 rounded-lg border bg-card">
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <PersonStanding className="h-4 w-4" />
                Postura
              </h4>
              <p className="text-sm text-muted-foreground">
                {analysis.postureAnalysis}
              </p>
            </div>

            {/* Tips */}
            {analysis.tips.length > 0 && (
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  Dicas para Melhores Fotos
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {analysis.tips.map((tip, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
