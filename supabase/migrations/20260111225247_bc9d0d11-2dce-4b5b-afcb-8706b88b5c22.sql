-- Create weekly_checkins table
CREATE TABLE public.weekly_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  expected_weight NUMERIC NOT NULL,
  actual_weight NUMERIC,
  weight_deviation NUMERIC,
  pace_status TEXT CHECK (pace_status IN ('on_track', 'ahead', 'behind', 'significantly_behind')),
  deficit_before NUMERIC,
  deficit_after NUMERIC,
  adjustment_applied BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

-- Enable RLS
ALTER TABLE public.weekly_checkins ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own checkins" ON public.weekly_checkins
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own checkins" ON public.weekly_checkins
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own checkins" ON public.weekly_checkins
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own checkins" ON public.weekly_checkins
  FOR DELETE USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_weekly_checkins_updated_at
  BEFORE UPDATE ON public.weekly_checkins
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add auto_adjust_deficit column to user_configurations
ALTER TABLE public.user_configurations 
ADD COLUMN auto_adjust_deficit BOOLEAN DEFAULT false;