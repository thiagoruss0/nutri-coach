import { useState } from 'react';
import { format } from 'date-fns';
import { AppHeader } from '@/components/AppHeader';
import { DateSelector } from '@/components/DateSelector';
import { DailyOverview } from '@/components/DailyOverview';
import { MealsSection } from '@/components/MealsSection';
import { ComparisonSection } from '@/components/ComparisonSection';
import { AlertsPanel } from '@/components/AlertsPanel';
import { WeeklySuggestionsPanel } from '@/components/WeeklySuggestionsPanel';
import { PerformanceInput } from '@/components/PerformanceInput';
import { DeficitIndicator } from '@/components/DeficitIndicator';
import { GoalAlertsCard } from '@/components/GoalAlertsCard';
import { WeeklyCheckinCard } from '@/components/WeeklyCheckinCard';
import { QuickWeightCard } from '@/components/QuickWeightCard';
import { useAlerts } from '@/hooks/useAlerts';
import { useConsumedMeals } from '@/hooks/useConsumedMeals';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateString = format(selectedDate, 'yyyy-MM-dd');
  const { config, dailyTargets } = useUserConfiguration();
  
  // Centralized consumed meals state - single source of truth
  const consumedMealsData = useConsumedMeals(dateString);
  
  // Pass totalConsumed to useAlerts to ensure consistent data source
  const { alerts, isTrainingDay } = useAlerts({
    date: dateString,
    totalConsumed: consumedMealsData.totalConsumed
  });

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="font-display text-4xl">Dashboard</h1>
          <DateSelector date={selectedDate} onChange={setSelectedDate} />
        </div>

        {/* Quick Weight Card */}
        <QuickWeightCard selectedDate={dateString} />

        {/* Weekly Check-in Card */}
        <WeeklyCheckinCard />

        {/* Goal Progress Alerts */}
        <GoalAlertsCard />

        {/* Daily Alerts Panel */}
        <AlertsPanel alerts={alerts} isTrainingDay={isTrainingDay} />

        {/* Performance Input - Only shown on training days */}
        <PerformanceInput date={dateString} isTrainingDay={isTrainingDay} />

        <DailyOverview date={dateString} consumedMealsData={consumedMealsData} />

        {/* Deficit Indicator - Only shown if TDEE-based targets are enabled */}
        {config?.use_tdee_based_targets && config.tdee && dailyTargets && (
          <DeficitIndicator 
            tdee={config.tdee}
            targetCalories={dailyTargets.calories}
            consumedCalories={consumedMealsData.totalConsumed.calories}
            phase={config.goal}
          />
        )}
        
        <MealsSection date={dateString} consumedMealsData={consumedMealsData} />
        
        <ComparisonSection date={dateString} consumedMealsData={consumedMealsData} />

        {/* Weekly Suggestions */}
        <WeeklySuggestionsPanel />
      </main>
    </div>
  );
}
