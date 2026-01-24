import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { AppHeader } from '@/components/AppHeader';
import { AIAnalysisCard } from '@/components/AIAnalysisCard';
import { PhotoComparisonCard } from '@/components/PhotoComparisonCard';
import { EvolutionComparison } from '@/components/EvolutionComparison';
import { 
  useBioimpedanceRecords,
  BioimpedanceMetricsGrid,
  BioimpedanceUploadDialog,
  BioimpedanceCharts,
  BioimpedanceHistory,
} from '@/components/bioimpedance';
import type { ChartDataPoint, ChartStats } from '@/components/bioimpedance';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2 } from 'lucide-react';

export default function Bioimpedance() {
  const { user, loading: authLoading } = useAuth();
  const { config } = useUserConfiguration();
  
  const {
    records,
    isLoading,
    dialogOpen,
    setDialogOpen,
    uploadStep,
    setUploadStep,
    extractedData,
    validationWarnings,
    existingRecordDate,
    saveMutation,
    deleteMutation,
    resetDialog,
    handleDataExtracted,
  } = useBioimpedanceRecords();

  // Prepare chart data
  const chartData: ChartDataPoint[] = useMemo(() => 
    records.map(r => ({
      date: format(parseISO(r.date), 'dd/MM', { locale: ptBR }),
      fullDate: r.date,
      peso: r.weight,
      gordura: r.body_fat_percentage,
      musculo: r.muscle_mass || r.skeletal_muscle_mass,
      agua: r.body_water,
      proteina: r.protein_mass,
      score: r.inbody_score,
    })), [records]);

  // Calculate chart statistics
  const chartStats: ChartStats | null = useMemo(() => {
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
          
          <BioimpedanceUploadDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            uploadStep={uploadStep}
            extractedData={extractedData}
            validationWarnings={validationWarnings}
            existingRecordDate={existingRecordDate}
            onDataExtracted={handleDataExtracted}
            onConfirm={(data) => saveMutation.mutate(data)}
            onCancel={resetDialog}
            onBackToUpload={() => setUploadStep('upload')}
            saving={saveMutation.isPending}
          />
        </div>

        {/* Metrics Cards */}
        {latestRecord && (
          <BioimpedanceMetricsGrid 
            latestRecord={latestRecord} 
            previousRecord={previousRecord} 
          />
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
          <BioimpedanceCharts 
            records={records}
            chartData={chartData}
            chartStats={chartStats}
            targetWeight={config?.target_weight}
            goal={config?.goal}
          />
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
        <BioimpedanceHistory 
          records={records}
          isLoading={isLoading}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      </main>
    </div>
  );
}
