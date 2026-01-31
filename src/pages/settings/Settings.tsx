import { Link } from 'react-router-dom';
import { AppHeader } from '@/components/AppHeader';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SyncIndicator } from '@/components/SyncIndicator';
import { ExportDataDialog } from '@/components/ExportDataDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Settings as SettingsIcon, Info, Download, Save, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSettingsForm, useSettingsCalculations } from './hooks';
import {
  GoalWeightSection,
  BodyCompositionSection,
  TrainingDaysSection,
  MacrosSection,
  TdeeMethodSection,
  SupperSection,
  AlertThresholdsSection,
  PersonalDataSection,
  AccountSection,
  SubscriptionSection,
} from './sections';

export default function Settings() {
  const { 
    config, loading, updateConfig, updateConfigDebounced, 
    applyPhasePreset, updateDeficitPercentage, 
    isSyncing, pendingCount, lastSaveStatus 
  } = useUserConfiguration();

  const { state, actions, weightConfirmDialog } = useSettingsForm({ config, updateConfig, applyPhasePreset });

  const { suggestedPhase, calculatedTdeeCarbs, dailyCalories, macroFeasibility } = useSettingsCalculations({
    config,
    weight: state.weight,
    proteinPerKg: state.proteinPerKg,
    carbsPerKg: state.carbsPerKg,
    fatPerKg: state.fatPerKg,
    targetWeight: state.targetWeight,
    goal: state.goal,
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="container py-6 space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-display text-4xl">Configurações</h1>
            <SyncIndicator 
              isSyncing={isSyncing} 
              pendingCount={pendingCount} 
              lastSaveStatus={lastSaveStatus} 
            />
          </div>
          <div className="flex items-center gap-2">
            <ExportDataDialog 
              trigger={
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Exportar Dados
                </Button>
              }
            />
            <Link to="/phases">
              <Button variant="outline" size="sm">
                <Info className="w-4 h-4 mr-2" />
                Entenda as Fases
              </Button>
            </Link>
          </div>
        </div>

        <GoalWeightSection 
          goal={state.goal}
          weight={state.weight}
          config={config}
          onPhaseChange={actions.handlePhaseChange}
          onWeightChange={actions.setWeight}
        />

        <BodyCompositionSection 
          targetWeight={state.targetWeight}
          targetBodyFat={state.targetBodyFat}
          goalDeadline={state.goalDeadline}
          autoAdjustDeficit={state.autoAdjustDeficit}
          weight={state.weight}
          goal={state.goal}
          config={config}
          suggestedPhase={suggestedPhase}
          onTargetWeightChange={actions.setTargetWeight}
          onTargetBodyFatChange={actions.setTargetBodyFat}
          onGoalDeadlineChange={actions.setGoalDeadline}
          onAutoAdjustDeficitChange={actions.setAutoAdjustDeficit}
          onApplyPhaseSuggestion={() => suggestedPhase && actions.handlePhaseChange(suggestedPhase)}
        />

        <TrainingDaysSection 
          trainingDays={state.trainingDays}
          onToggleDay={actions.toggleTrainingDay}
        />

        <MacrosSection 
          config={config}
          goal={state.goal}
          weight={state.weight}
          proteinPerKg={state.proteinPerKg}
          carbsPerKg={state.carbsPerKg}
          fatPerKg={state.fatPerKg}
          calculatedTdeeCarbs={calculatedTdeeCarbs}
          dailyCalories={dailyCalories}
          isSyncing={isSyncing}
          onProteinChange={actions.setProteinPerKg}
          onCarbsChange={actions.setCarbsPerKg}
          onFatChange={actions.setFatPerKg}
          updateConfigDebounced={updateConfigDebounced}
          macroFeasibility={macroFeasibility}
        />

        <TdeeMethodSection 
          config={config}
          goal={state.goal}
          deficitSliderValue={state.deficitSliderValue}
          onDeficitSliderChange={actions.setDeficitSliderValue}
          updateConfig={updateConfig}
          updateDeficitPercentage={updateDeficitPercentage}
        />

        <SupperSection 
          supperEnabled={state.supperEnabled}
          onSupperChange={actions.setSupperEnabled}
        />

        <AlertThresholdsSection 
          thresholdCarbsLow={state.thresholdCarbsLow}
          thresholdProteinLow={state.thresholdProteinLow}
          thresholdCaloriesLow={state.thresholdCaloriesLow}
          thresholdCaloriesHigh={state.thresholdCaloriesHigh}
          onThresholdCarbsLowChange={actions.setThresholdCarbsLow}
          onThresholdProteinLowChange={actions.setThresholdProteinLow}
          onThresholdCaloriesLowChange={actions.setThresholdCaloriesLow}
          onThresholdCaloriesHighChange={actions.setThresholdCaloriesHigh}
        />

        <PersonalDataSection 
          config={config}
          resettingOnboarding={state.resettingOnboarding}
          onRestartOnboarding={actions.handleRestartOnboarding}
        />

        <SubscriptionSection />

        <AccountSection />

        {/* Save Button */}
        <div className="flex justify-end">
          <Button 
            onClick={actions.handleSave} 
            disabled={state.saving || isSyncing}
            className={cn(
              'min-w-[140px]',
              state.saved ? 'bg-success hover:bg-success' : 'gradient-primary'
            )}
          >
            {state.saved ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Salvo!
              </>
            ) : state.saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Salvar
              </>
            )}
          </Button>
        </div>

        {/* Weight Overwrite Confirmation Dialog */}
        <AlertDialog 
          open={weightConfirmDialog.show} 
          onOpenChange={(open) => !open && weightConfirmDialog.onCancel()}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sobrescrever peso de hoje?</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                <span className="block">
                  Você já registrou <strong className="text-foreground">{weightConfirmDialog.existingWeight} kg</strong> hoje no Dashboard.
                </span>
                <span className="block">
                  Deseja substituir por <strong className="text-foreground">{weightConfirmDialog.newWeight} kg</strong>?
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={weightConfirmDialog.onCancel}>
                Manter peso atual
              </AlertDialogCancel>
              <AlertDialogAction onClick={weightConfirmDialog.onConfirm}>
                Substituir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
