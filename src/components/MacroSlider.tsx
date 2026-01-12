import React, { useMemo } from "react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { Check, AlertTriangle } from "lucide-react";

interface MacroSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: "g/kg" | "%";
  colorClass: "protein" | "carbs" | "fat";
  weight?: number;
  dailyCalories?: number;
  showDailyGrams?: boolean;
  showPercentage?: boolean;
  disabled?: boolean;
  isSaving?: boolean;
}

type Zone = "safe" | "warning" | "error";

const getZoneColor = (value: number, min: number, max: number): Zone => {
  const range = max - min;
  const margin = range * 0.15; // 15% do range nas extremidades

  if (value < min || value > max) {
    return "error";
  }
  if (value <= min + margin || value >= max - margin) {
    return "warning";
  }
  return "safe";
};

const zoneStyles: Record<Zone, { 
  track: string; 
  range: string; 
  thumb: string; 
  badge: string;
  badgeText: string;
}> = {
  safe: {
    track: "bg-muted",
    range: "bg-success",
    thumb: "border-success bg-success/20",
    badge: "bg-success/20 text-success",
    badgeText: "Ideal",
  },
  warning: {
    track: "bg-muted",
    range: "bg-warning",
    thumb: "border-warning bg-warning/20",
    badge: "bg-warning/20 text-warning",
    badgeText: "Limite",
  },
  error: {
    track: "bg-muted",
    range: "bg-destructive",
    thumb: "border-destructive bg-destructive/20",
    badge: "bg-destructive/20 text-destructive",
    badgeText: "Fora do range",
  },
};

const macroColorMap = {
  protein: "text-protein",
  carbs: "text-carbs",
  fat: "text-fat",
};

export function MacroSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.1,
  unit,
  colorClass,
  weight = 70,
  dailyCalories = 2000,
  showDailyGrams = true,
  showPercentage = false,
  disabled = false,
  isSaving = false,
}: MacroSliderProps) {
  const zone = useMemo(() => getZoneColor(value, min, max), [value, min, max]);
  const styles = zoneStyles[zone];
  const textColor = macroColorMap[colorClass];

  // Calculate daily grams based on unit type
  const dailyGrams = useMemo(() => {
    if (unit === "g/kg") {
      return value * weight;
    } else {
      // % of calories - convert to grams
      // Assuming fat for now (9 cal/g), but could be parameterized
      const calories = (value / 100) * dailyCalories;
      return colorClass === "fat" ? calories / 9 : calories / 4;
    }
  }, [value, weight, dailyCalories, unit, colorClass]);

  // Calculate percentage if it's g/kg
  const percentage = useMemo(() => {
    if (unit === "%") return value;
    const calPerGram = colorClass === "fat" ? 9 : 4;
    const totalCals = dailyGrams * calPerGram;
    return dailyCalories > 0 ? (totalCals / dailyCalories) * 100 : 0;
  }, [unit, dailyGrams, dailyCalories, colorClass, value]);

  const handleChange = (newValue: number[]) => {
    onChange(newValue[0]);
  };

  return (
    <div className="space-y-4">
      {/* Header with label, value and zone indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn("font-medium", textColor)}>{label}</span>
          {zone !== "safe" && (
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1", styles.badge)}>
              {zone === "warning" && <AlertTriangle className="w-3 h-3" />}
              {styles.badgeText}
            </span>
          )}
          {zone === "safe" && (
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1", styles.badge)}>
              <Check className="w-3 h-3" />
              {styles.badgeText}
            </span>
          )}
          {isSaving && (
            <span className="text-xs text-muted-foreground animate-pulse">
              Salvando...
            </span>
          )}
        </div>
        <div className="text-right">
          <span className={cn("font-display text-2xl", textColor)}>
            {unit === "%" ? value.toFixed(0) : value.toFixed(1)}
          </span>
          <span className="text-sm text-muted-foreground ml-1">{unit}</span>
        </div>
      </div>

      {/* Slider with zone-based colors */}
      <Slider
        value={[value]}
        onValueChange={handleChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="py-2"
        trackColorClass={styles.track}
        rangeColorClass={styles.range}
        thumbColorClass={styles.thumb}
      />

      {/* Footer with range info and calculated values */}
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {unit === "%" ? `${min.toFixed(0)}%` : `${min.toFixed(1)} ${unit}`}
        </span>
        <div className="flex items-center gap-2">
          {showDailyGrams && (
            <span className={cn("font-medium", textColor)}>
              Diário: {dailyGrams.toFixed(0)}g
            </span>
          )}
          {showPercentage && unit === "g/kg" && (
            <span className="text-muted-foreground">
              ({percentage.toFixed(0)}%)
            </span>
          )}
        </div>
        <span>
          {unit === "%" ? `${max.toFixed(0)}%` : `${max.toFixed(1)} ${unit}`}
        </span>
      </div>
    </div>
  );
}
