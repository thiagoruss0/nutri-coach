import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { BodyEvolution, ExtractedData } from '../types';

export function useBioimpedanceRecords() {
  const { user } = useAuth();
  const { syncCurrentWeight } = useUserConfiguration();
  const queryClient = useQueryClient();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<'upload' | 'review'>('upload');
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [existingRecordDate, setExistingRecordDate] = useState<string | null>(null);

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
        .upsert({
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
        }, { 
          onConflict: 'user_id,date'
        });
      
      if (error) throw error;
      
      return { weight: data.weight, date: recordDate };
    },
    onSuccess: async (result) => {
      queryClient.invalidateQueries({ queryKey: ['body-evolution'] });
      // Invalidar user-configuration para sincronizar peso em todos os componentes
      queryClient.invalidateQueries({ queryKey: ['user-configuration'] });
      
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
    setExistingRecordDate(null);
  };

  const checkExistingRecord = useCallback(async (date: string): Promise<boolean> => {
    if (!user?.id) return false;
    
    const { data } = await supabase
      .from('body_evolution')
      .select('id, date')
      .eq('user_id', user.id)
      .eq('date', date)
      .maybeSingle();
    
    return !!data;
  }, [user?.id]);

  const handleDataExtracted = async (data: ExtractedData, path: string, warnings?: string[]) => {
    setExtractedData(data);
    setFilePath(path);
    setValidationWarnings(warnings || []);
    
    // Check if record exists for this date
    const recordDate = data.date || format(new Date(), 'yyyy-MM-dd');
    const exists = await checkExistingRecord(recordDate);
    setExistingRecordDate(exists ? recordDate : null);
    
    setUploadStep('review');
  };

  return {
    records,
    isLoading,
    dialogOpen,
    setDialogOpen,
    uploadStep,
    setUploadStep,
    extractedData,
    validationWarnings,
    existingRecordDate,
    filePath,
    saveMutation,
    deleteMutation,
    resetDialog,
    handleDataExtracted,
  };
}
