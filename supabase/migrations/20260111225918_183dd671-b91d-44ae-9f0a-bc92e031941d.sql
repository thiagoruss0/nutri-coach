-- Create monthly_reports table
CREATE TABLE public.monthly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  report_month DATE NOT NULL,
  
  -- Weight metrics
  start_weight NUMERIC,
  end_weight NUMERIC,
  weight_change NUMERIC,
  lowest_weight NUMERIC,
  highest_weight NUMERIC,
  avg_weight NUMERIC,
  
  -- Body composition metrics
  start_body_fat NUMERIC,
  end_body_fat NUMERIC,
  body_fat_change NUMERIC,
  
  -- Check-in metrics
  total_checkins INTEGER DEFAULT 0,
  checkins_on_track INTEGER DEFAULT 0,
  checkins_behind INTEGER DEFAULT 0,
  checkins_ahead INTEGER DEFAULT 0,
  
  -- Deficit adjustments
  deficit_adjustments JSONB DEFAULT '[]'::jsonb,
  total_adjustments INTEGER DEFAULT 0,
  
  -- Nutrition metrics
  avg_daily_calories NUMERIC,
  avg_daily_protein NUMERIC,
  avg_daily_carbs NUMERIC,
  avg_daily_fat NUMERIC,
  days_logged INTEGER DEFAULT 0,
  
  -- AI analysis
  ai_summary TEXT,
  ai_highlights JSONB DEFAULT '[]'::jsonb,
  ai_recommendations JSONB DEFAULT '[]'::jsonb,
  
  -- Goal progress
  goal_progress_percentage NUMERIC,
  pace_status TEXT,
  
  -- Metadata
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  UNIQUE(user_id, report_month)
);

-- Enable RLS
ALTER TABLE public.monthly_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own reports" 
ON public.monthly_reports 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reports" 
ON public.monthly_reports 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reports" 
ON public.monthly_reports 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reports" 
ON public.monthly_reports 
FOR DELETE 
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_monthly_reports_updated_at
BEFORE UPDATE ON public.monthly_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();