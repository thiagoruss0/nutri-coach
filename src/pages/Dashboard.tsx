import { useState } from 'react';
import { format } from 'date-fns';
import { AppHeader } from '@/components/AppHeader';
import { DateSelector } from '@/components/DateSelector';
import { DailyOverview } from '@/components/DailyOverview';
import { MealsSection } from '@/components/MealsSection';
import { ComparisonSection } from '@/components/ComparisonSection';
import { AlertsPanel } from '@/components/AlertsPanel';
import { WeeklySuggestionsPanel } from '@/components/WeeklySuggestionsPanel';
import { useAlerts } from '@/hooks/useAlerts';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const dateString = format(selectedDate, 'yyyy-MM-dd');
  const { alerts, isTrainingDay } = useAlerts(dateString);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="font-display text-4xl">Dashboard</h1>
          <DateSelector date={selectedDate} onChange={setSelectedDate} />
        </div>

        {/* Daily Alerts Panel */}
        <AlertsPanel alerts={alerts} isTrainingDay={isTrainingDay} />

        <DailyOverview date={dateString} />
        
        <MealsSection date={dateString} />
        
        <ComparisonSection date={dateString} />

        {/* Weekly Suggestions */}
        <WeeklySuggestionsPanel />
      </main>
    </div>
  );
}
