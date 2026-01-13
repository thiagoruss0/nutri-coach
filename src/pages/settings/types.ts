import { Phase, UserConfiguration } from '@/hooks/useUserConfiguration';

export interface SettingsFormState {
  weight: string;
  goal: Phase;
  proteinPerKg: string;
  carbsPerKg: string;
  fatPerKg: string;
  trainingDays: number[];
  supperEnabled: boolean;
  targetWeight: string;
  targetBodyFat: string;
  goalDeadline: string;
  autoAdjustDeficit: boolean;
  deficitSliderValue: number;
  thresholdCarbsLow: string;
  thresholdProteinLow: string;
  thresholdCaloriesLow: string;
  thresholdCaloriesHigh: string;
  saving: boolean;
  saved: boolean;
  resettingOnboarding: boolean;
}

export interface SettingsFormActions {
  setWeight: (value: string) => void;
  setGoal: (value: Phase) => void;
  setProteinPerKg: (value: string) => void;
  setCarbsPerKg: (value: string) => void;
  setFatPerKg: (value: string) => void;
  setTrainingDays: React.Dispatch<React.SetStateAction<number[]>>;
  setSupperEnabled: (value: boolean) => void;
  setTargetWeight: (value: string) => void;
  setTargetBodyFat: (value: string) => void;
  setGoalDeadline: (value: string) => void;
  setAutoAdjustDeficit: (value: boolean) => void;
  setDeficitSliderValue: (value: number) => void;
  setThresholdCarbsLow: (value: string) => void;
  setThresholdProteinLow: (value: string) => void;
  setThresholdCaloriesLow: (value: string) => void;
  setThresholdCaloriesHigh: (value: string) => void;
  handlePhaseChange: (phase: Phase) => void;
  toggleTrainingDay: (day: number) => void;
  handleSave: () => Promise<void>;
  handleRestartOnboarding: () => Promise<void>;
}

export interface MacroFeasibility {
  valid: boolean;
  carbsPerKg: number;
  message?: string;
  maxProteinPerKg?: number;
  maxFatPct?: number;
}

export interface SettingsComputedValues {
  suggestedPhase: Phase | null;
  calculatedTdeeCarbs: number;
  dailyCalories: number;
  macroFeasibility: MacroFeasibility | null;
}

export interface SettingsHookReturn {
  state: SettingsFormState;
  actions: SettingsFormActions;
  computed: SettingsComputedValues;
}
