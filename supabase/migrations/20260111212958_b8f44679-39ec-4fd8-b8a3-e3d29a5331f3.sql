-- Create performance_logs table for tracking strength and fatigue on training days
CREATE TABLE public.performance_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  strength_level integer NOT NULL,
  fatigue_level integer NOT NULL,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT strength_level_range CHECK (strength_level >= 1 AND strength_level <= 5),
  CONSTRAINT fatigue_level_range CHECK (fatigue_level >= 1 AND fatigue_level <= 5),
  CONSTRAINT unique_user_date UNIQUE (user_id, date)
);

-- Enable Row Level Security
ALTER TABLE public.performance_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own logs" 
ON public.performance_logs 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own logs" 
ON public.performance_logs 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own logs" 
ON public.performance_logs 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own logs" 
ON public.performance_logs 
FOR DELETE 
USING (auth.uid() = user_id);