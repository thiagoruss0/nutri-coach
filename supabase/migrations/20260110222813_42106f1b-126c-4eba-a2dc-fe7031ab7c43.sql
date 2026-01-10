-- Create storage bucket for body analysis reports
INSERT INTO storage.buckets (id, name, public)
VALUES ('body-reports', 'body-reports', false)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for the bucket
CREATE POLICY "Users can upload their own reports"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'body-reports' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own reports"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'body-reports' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own reports"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'body-reports' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add new columns to body_evolution for InBody/Fitdays data
ALTER TABLE public.body_evolution
ADD COLUMN IF NOT EXISTS report_source TEXT,
ADD COLUMN IF NOT EXISTS inbody_score INTEGER,
ADD COLUMN IF NOT EXISTS skeletal_muscle_mass NUMERIC,
ADD COLUMN IF NOT EXISTS body_water NUMERIC,
ADD COLUMN IF NOT EXISTS protein_mass NUMERIC,
ADD COLUMN IF NOT EXISTS mineral_mass NUMERIC,
ADD COLUMN IF NOT EXISTS bmi NUMERIC,
ADD COLUMN IF NOT EXISTS bmr NUMERIC,
ADD COLUMN IF NOT EXISTS visceral_fat_level INTEGER,
ADD COLUMN IF NOT EXISTS report_file_path TEXT;