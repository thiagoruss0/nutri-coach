-- Add gender, age and height columns for precise TDEE calculation
ALTER TABLE user_configurations
ADD COLUMN gender text DEFAULT 'male',
ADD COLUMN age integer DEFAULT 30,
ADD COLUMN height numeric DEFAULT 175;