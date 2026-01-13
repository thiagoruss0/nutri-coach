import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { formatISODate } from '@/utils/dateUtils';
import { toast } from 'sonner';

export interface BodyEvolution {
  id: string;
  date: string;
  weight: number;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  notes: string | null;
  report_source: string | null;
  inbody_score: number | null;
  skeletal_muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  report_file_path: string | null;
}

interface FormData {
  date: string;
  weight: string;
  bodyFat: string;
  muscleMass: string;
  notes: string;
}

const initialFormData: FormData = {
  date: formatISODate(new Date()),
  weight: '',
  bodyFat: '',
  muscleMass: '',
  notes: '',
};

export function useBodyEvolution() {
  const { user } = useAuth();
  const { config, syncCurrentWeight } = useUserConfiguration();
  const queryClient = useQueryClient();
  
  // Records state
  const [records, setRecords] = useState<BodyEvolution[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [saving, setSaving] = useState(false);

  // Fetch records
  const fetchRecords = useCallback(async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('body_evolution')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: true });

    if (!error && data) {
      setRecords(data as BodyEvolution[]);
    }
    setLoading(false);
  }, [user]);

  // Initial fetch
  useEffect(() => {
    if (user) fetchRecords();
  }, [user, fetchRecords]);

  // Form field updaters
  const updateField = useCallback(<K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Reset and close dialog
  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    setFormData(initialFormData);
  }, []);

  // Open dialog
  const openDialog = useCallback(() => {
    setDialogOpen(true);
  }, []);

  // Submit handler
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    const weightValue = parseFloat(formData.weight);
    
    const { error } = await supabase
      .from('body_evolution')
      .upsert({
        user_id: user.id,
        date: formData.date,
        weight: weightValue,
        body_fat_percentage: formData.bodyFat ? parseFloat(formData.bodyFat) : null,
        muscle_mass: formData.muscleMass ? parseFloat(formData.muscleMass) : null,
        notes: formData.notes || null,
      }, { onConflict: 'user_id,date' });

    if (!error) {
      await fetchRecords();
      await syncCurrentWeight(weightValue, formData.date, 'evolution');
      // Invalidar user-configuration para sincronizar peso em todos os componentes
      queryClient.invalidateQueries({ queryKey: ['user-configuration'] });
      closeDialog();
      toast.success('Registro salvo com sucesso!');
    } else {
      toast.error('Erro ao salvar registro');
    }
    setSaving(false);
  }, [user, formData, fetchRecords, syncCurrentWeight, closeDialog]);

  // Computed values
  const latestRecord = records[records.length - 1] || null;
  const previousRecord = records[records.length - 2] || null;
  
  const weightChange = latestRecord && previousRecord 
    ? latestRecord.weight - previousRecord.weight 
    : null;

  const chartData = records.map(r => ({
    date: r.date,
    Peso: r.weight,
    'Gordura (%)': r.body_fat_percentage,
    'Massa Magra': r.muscle_mass || r.skeletal_muscle_mass,
  }));

  return {
    // Data
    records,
    loading,
    config,
    
    // Computed
    latestRecord,
    previousRecord,
    weightChange,
    chartData,
    
    // Dialog
    dialogOpen,
    openDialog,
    closeDialog,
    
    // Form
    formData,
    updateField,
    saving,
    handleSubmit,
    
    // Actions
    refetch: fetchRecords,
  };
}
