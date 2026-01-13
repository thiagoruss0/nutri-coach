import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format, subMonths, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useToast } from './use-toast';

export interface AIHighlight {
  type: 'positive' | 'warning' | 'neutral';
  text: string;
}

export interface DeficitAdjustment {
  date: string;
  from: number;
  to: number;
}

export interface DailyWeightData {
  date: string;
  weight: number;
}

export interface DailyNutritionData {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// Safe parsers for JSONB fields
const parseDeficitAdjustments = (data: unknown): DeficitAdjustment[] => {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is DeficitAdjustment => 
    typeof item === 'object' && 
    item !== null &&
    'date' in item && typeof (item as Record<string, unknown>).date === 'string' &&
    'from' in item && typeof (item as Record<string, unknown>).from === 'number' &&
    'to' in item && typeof (item as Record<string, unknown>).to === 'number'
  );
};

const parseAIHighlights = (data: unknown): AIHighlight[] => {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is AIHighlight =>
    typeof item === 'object' &&
    item !== null &&
    'type' in item && ['positive', 'warning', 'neutral'].includes((item as Record<string, unknown>).type as string) &&
    'text' in item && typeof (item as Record<string, unknown>).text === 'string'
  );
};

const parseStringArray = (data: unknown): string[] => {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is string => typeof item === 'string');
};

const parseDailyWeightData = (data: unknown): DailyWeightData[] => {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is DailyWeightData =>
    typeof item === 'object' &&
    item !== null &&
    'date' in item && typeof (item as Record<string, unknown>).date === 'string' &&
    'weight' in item && typeof (item as Record<string, unknown>).weight === 'number'
  );
};

const parseDailyNutritionData = (data: unknown): DailyNutritionData[] => {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is DailyNutritionData =>
    typeof item === 'object' &&
    item !== null &&
    'date' in item && typeof (item as Record<string, unknown>).date === 'string' &&
    'calories' in item && typeof (item as Record<string, unknown>).calories === 'number' &&
    'protein' in item && typeof (item as Record<string, unknown>).protein === 'number' &&
    'carbs' in item && typeof (item as Record<string, unknown>).carbs === 'number' &&
    'fat' in item && typeof (item as Record<string, unknown>).fat === 'number'
  );
};

export interface MonthlyReport {
  id: string;
  user_id: string;
  report_month: string;
  start_weight: number | null;
  end_weight: number | null;
  weight_change: number | null;
  lowest_weight: number | null;
  highest_weight: number | null;
  avg_weight: number | null;
  start_body_fat: number | null;
  end_body_fat: number | null;
  body_fat_change: number | null;
  total_checkins: number;
  checkins_on_track: number;
  checkins_behind: number;
  checkins_ahead: number;
  deficit_adjustments: DeficitAdjustment[];
  total_adjustments: number;
  avg_daily_calories: number | null;
  avg_daily_protein: number | null;
  avg_daily_carbs: number | null;
  avg_daily_fat: number | null;
  days_logged: number;
  ai_summary: string | null;
  ai_highlights: AIHighlight[];
  ai_recommendations: string[];
  goal_progress_percentage: number | null;
  pace_status: string | null;
  daily_weight_data: DailyWeightData[];
  daily_nutrition_data: DailyNutritionData[];
  generated_at: string;
  created_at: string;
  updated_at: string;
}

export function useMonthlyReports() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch all reports
  const { data: reports, isLoading, refetch } = useQuery({
    queryKey: ['monthly-reports', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('monthly_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('report_month', { ascending: false });

      if (error) {
        console.error('Error fetching monthly reports:', error);
        return [];
      }

      // Parse JSONB fields with validation
      return (data || []).map(report => ({
        ...report,
        deficit_adjustments: parseDeficitAdjustments(report.deficit_adjustments),
        ai_highlights: parseAIHighlights(report.ai_highlights),
        ai_recommendations: parseStringArray(report.ai_recommendations),
        daily_weight_data: parseDailyWeightData(report.daily_weight_data),
        daily_nutrition_data: parseDailyNutritionData(report.daily_nutrition_data),
      })) as MonthlyReport[];
    },
    enabled: !!user,
  });

  // Check if last month's report is pending
  const pendingMonth = useMemo(() => {
    if (!reports) return null;

    const lastMonth = startOfMonth(subMonths(new Date(), 1));
    const lastMonthStr = format(lastMonth, 'yyyy-MM-dd');

    const hasReport = reports.some(r => r.report_month === lastMonthStr);
    
    if (!hasReport) {
      return {
        date: lastMonth,
        label: format(lastMonth, "MMMM 'de' yyyy", { locale: ptBR }),
        month: format(lastMonth, 'yyyy-MM'),
      };
    }

    return null;
  }, [reports]);

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async (month: string) => {
      setIsGenerating(true);
      
      const { data, error } = await supabase.functions.invoke('generate-monthly-report', {
        body: { month },
      });

      if (error) {
        throw new Error(error.message || 'Erro ao gerar relatório');
      }

      return data as MonthlyReport;
    },
    onSuccess: (data) => {
      setIsGenerating(false);
      queryClient.invalidateQueries({ queryKey: ['monthly-reports'] });
      toast({
        title: 'Relatório gerado!',
        description: 'Seu relatório mensal foi gerado com sucesso.',
      });
    },
    onError: (error: Error) => {
      setIsGenerating(false);
      toast({
        title: 'Erro ao gerar relatório',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Get available months for report generation
  const availableMonths = useMemo(() => {
    const months = [];
    const now = new Date();
    
    // Last 12 months (excluding current month)
    for (let i = 1; i <= 12; i++) {
      const date = startOfMonth(subMonths(now, i));
      const monthStr = format(date, 'yyyy-MM');
      const hasReport = reports?.some(r => r.report_month === format(date, 'yyyy-MM-dd'));
      
      months.push({
        date,
        month: monthStr,
        label: format(date, "MMMM 'de' yyyy", { locale: ptBR }),
        hasReport,
      });
    }

    return months;
  }, [reports]);

  return {
    reports: reports || [],
    isLoading,
    isGenerating,
    pendingMonth,
    availableMonths,
    generateReport: (month: string) => generateReportMutation.mutate(month),
    refetch,
  };
}
