export interface BodyEvolution {
  id: string;
  date: string;
  weight: number;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  skeletal_muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
  report_source: string | null;
  report_file_path: string | null;
  notes: string | null;
}

export interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

export interface ChartDataPoint {
  date: string;
  fullDate: string;
  peso: number;
  gordura: number | null;
  musculo: number | null;
  agua: number | null;
  proteina: number | null;
  score: number | null;
  [key: string]: string | number | null;
}

export interface ChartStats {
  weight: {
    first: number;
    last: number;
    change: number;
    changePct: number;
  };
  fat: {
    first: number;
    last: number;
    change: number | null;
  } | null;
  muscle: {
    first: number;
    last: number;
    change: number | null;
  } | null;
}
