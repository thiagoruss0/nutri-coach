import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { format as formatDate } from 'date-fns';
import { toast } from 'sonner';

export type ExportFormat = 'csv' | 'json';
export type ExportType = 'meals' | 'evolution' | 'all';

export function useExportData() {
  const { user } = useAuth();

  const exportMeals = async (format: ExportFormat): Promise<string | null> => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('consumed_meals')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false });

    if (error) {
      toast.error('Erro ao exportar refeições');
      return null;
    }

    if (!data || data.length === 0) {
      toast.error('Nenhum dado de refeições para exportar');
      return null;
    }

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    }

    // CSV format
    const headers = ['data', 'refeicao', 'proteina_g', 'carboidrato_g', 'gordura_g', 'calorias', 'notas'];
    const rows = data.map(meal => [
      meal.date,
      meal.meal_type,
      meal.protein_grams,
      meal.carbs_grams,
      meal.fat_grams,
      (Number(meal.protein_grams) * 4 + Number(meal.carbs_grams) * 4 + Number(meal.fat_grams) * 9).toFixed(0),
      meal.notes || '',
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  };

  const exportEvolution = async (format: ExportFormat): Promise<string | null> => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('body_evolution')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false });

    if (error) {
      toast.error('Erro ao exportar evolução corporal');
      return null;
    }

    if (!data || data.length === 0) {
      toast.error('Nenhum dado de evolução para exportar');
      return null;
    }

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    }

    // CSV format
    const headers = [
      'data', 'peso_kg', 'gordura_pct', 'massa_muscular_kg', 'massa_esqueletica_kg',
      'agua_corporal_l', 'proteina_kg', 'mineral_kg', 'imc', 'tmb_kcal',
      'gordura_visceral', 'pontuacao_inbody', 'fonte', 'notas'
    ];
    const rows = data.map(record => [
      record.date,
      record.weight,
      record.body_fat_percentage || '',
      record.muscle_mass || '',
      record.skeletal_muscle_mass || '',
      record.body_water || '',
      record.protein_mass || '',
      record.mineral_mass || '',
      record.bmi || '',
      record.bmr || '',
      record.visceral_fat_level || '',
      record.inbody_score || '',
      record.report_source || '',
      record.notes || '',
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  };

  const downloadFile = (content: string, filename: string, type: 'csv' | 'json') => {
    const mimeType = type === 'json' ? 'application/json' : 'text/csv';
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportData = async (type: ExportType, exportFormat: ExportFormat) => {
    const timestamp = formatDate(new Date(), 'yyyy-MM-dd');

    if (type === 'meals' || type === 'all') {
      const mealsContent = await exportMeals(exportFormat);
      if (mealsContent) {
        downloadFile(mealsContent, `refeicoes_${timestamp}.${exportFormat}`, exportFormat);
        if (type === 'meals') {
          toast.success('Refeições exportadas com sucesso!');
        }
      }
    }

    if (type === 'evolution' || type === 'all') {
      const evolutionContent = await exportEvolution(exportFormat);
      if (evolutionContent) {
        downloadFile(evolutionContent, `evolucao_${timestamp}.${exportFormat}`, exportFormat);
        if (type === 'evolution') {
          toast.success('Evolução corporal exportada com sucesso!');
        }
      }
    }

    if (type === 'all') {
      toast.success('Todos os dados exportados com sucesso!');
    }
  };

  return { exportData };
}
