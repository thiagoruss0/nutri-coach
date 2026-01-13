import { Activity, Scale, Flame, TrendingUp, Droplets, Heart } from 'lucide-react';
import { BioimpedanceMetricCard } from './BioimpedanceMetricCard';
import type { BodyEvolution } from './types';

interface BioimpedanceMetricsGridProps {
  latestRecord: BodyEvolution;
  previousRecord?: BodyEvolution | null;
}

export function BioimpedanceMetricsGrid({ latestRecord, previousRecord }: BioimpedanceMetricsGridProps) {
  const getTrend = (current: number | null, previous: number | null) => {
    if (current === null || previous === null) return null;
    return current - previous;
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <BioimpedanceMetricCard
        title="InBody Score"
        value={latestRecord.inbody_score}
        unit="/100"
        icon={Activity}
        trend={getTrend(latestRecord.inbody_score, previousRecord?.inbody_score ?? null)}
        colorClass="from-primary to-primary/80"
      />
      <BioimpedanceMetricCard
        title="Peso"
        value={latestRecord.weight}
        unit="kg"
        icon={Scale}
        trend={getTrend(latestRecord.weight, previousRecord?.weight ?? null)}
        colorClass="from-secondary to-secondary/80"
      />
      <BioimpedanceMetricCard
        title="Gordura"
        value={latestRecord.body_fat_percentage}
        unit="%"
        icon={Flame}
        trend={getTrend(latestRecord.body_fat_percentage, previousRecord?.body_fat_percentage ?? null)}
        colorClass="from-destructive to-destructive/80"
      />
      <BioimpedanceMetricCard
        title="Massa Muscular"
        value={latestRecord.muscle_mass || latestRecord.skeletal_muscle_mass}
        unit="kg"
        icon={TrendingUp}
        trend={getTrend(
          latestRecord.muscle_mass || latestRecord.skeletal_muscle_mass, 
          (previousRecord?.muscle_mass || previousRecord?.skeletal_muscle_mass) ?? null
        )}
        colorClass="from-accent to-accent/80"
      />
      <BioimpedanceMetricCard
        title="Água Corporal"
        value={latestRecord.body_water}
        unit="L"
        icon={Droplets}
        trend={getTrend(latestRecord.body_water, previousRecord?.body_water ?? null)}
        colorClass="from-blue-500 to-blue-600"
      />
      <BioimpedanceMetricCard
        title="TMB"
        value={latestRecord.bmr}
        unit="kcal"
        icon={Heart}
        trend={getTrend(latestRecord.bmr, previousRecord?.bmr ?? null)}
        colorClass="from-pink-500 to-pink-600"
      />
    </div>
  );
}
