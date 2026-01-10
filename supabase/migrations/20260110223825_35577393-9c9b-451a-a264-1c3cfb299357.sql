-- Add MAINTAIN phase support and additional configuration fields

-- Add training_days column (array of weekday numbers 0-6, where 0=Sunday)
ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS training_days integer[] DEFAULT ARRAY[1, 3, 5];

-- Add threshold configurations for alerts
ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS threshold_carbs_low numeric DEFAULT 0.90;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS threshold_protein_low numeric DEFAULT 0.95;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS threshold_calories_low numeric DEFAULT 0.90;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS threshold_calories_high numeric DEFAULT 1.10;

-- Add supper (ceia) meal percentages
ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS supper_protein_pct numeric DEFAULT 0.00;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS supper_carbs_pct numeric DEFAULT 0.00;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS supper_fat_pct numeric DEFAULT 0.00;

ALTER TABLE public.user_configurations 
ADD COLUMN IF NOT EXISTS supper_enabled boolean DEFAULT false;

-- Update goal check to include MAINTAIN
-- Note: We'll handle this in the app logic since the column is text type