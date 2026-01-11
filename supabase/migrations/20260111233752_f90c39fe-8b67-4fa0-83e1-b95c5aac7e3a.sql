-- Add daily data columns for charts in monthly reports
ALTER TABLE monthly_reports
ADD COLUMN IF NOT EXISTS daily_weight_data JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS daily_nutrition_data JSONB DEFAULT '[]';