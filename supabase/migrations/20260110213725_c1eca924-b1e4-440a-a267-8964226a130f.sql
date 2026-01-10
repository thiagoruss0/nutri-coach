-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data ->> 'full_name');
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create user_configurations table
CREATE TABLE public.user_configurations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_weight DECIMAL(5,2) NOT NULL DEFAULT 70.0,
  goal TEXT NOT NULL DEFAULT 'CUT' CHECK (goal IN ('CUT', 'GANHO')),
  protein_per_kg DECIMAL(4,2) NOT NULL DEFAULT 2.0,
  carbs_per_kg DECIMAL(4,2) NOT NULL DEFAULT 3.0,
  fat_per_kg DECIMAL(4,2) NOT NULL DEFAULT 0.8,
  post_workout_protein_pct DECIMAL(3,2) NOT NULL DEFAULT 0.30,
  post_workout_carbs_pct DECIMAL(3,2) NOT NULL DEFAULT 0.35,
  post_workout_fat_pct DECIMAL(3,2) NOT NULL DEFAULT 0.20,
  breakfast_protein_pct DECIMAL(3,2) NOT NULL DEFAULT 0.25,
  breakfast_carbs_pct DECIMAL(3,2) NOT NULL DEFAULT 0.25,
  breakfast_fat_pct DECIMAL(3,2) NOT NULL DEFAULT 0.30,
  lunch_protein_pct DECIMAL(3,2) NOT NULL DEFAULT 0.25,
  lunch_carbs_pct DECIMAL(3,2) NOT NULL DEFAULT 0.25,
  lunch_fat_pct DECIMAL(3,2) NOT NULL DEFAULT 0.30,
  snack_protein_pct DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  snack_carbs_pct DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  snack_fat_pct DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  dinner_protein_pct DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  dinner_carbs_pct DECIMAL(3,2) NOT NULL DEFAULT 0.05,
  dinner_fat_pct DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS on user_configurations
ALTER TABLE public.user_configurations ENABLE ROW LEVEL SECURITY;

-- User configurations policies
CREATE POLICY "Users can view their own config" ON public.user_configurations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own config" ON public.user_configurations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own config" ON public.user_configurations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own config" ON public.user_configurations
  FOR DELETE USING (auth.uid() = user_id);

-- Create consumed_meals table (daily meal logs)
CREATE TABLE public.consumed_meals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('post_workout', 'breakfast', 'lunch', 'snack', 'dinner')),
  protein_grams DECIMAL(6,2) NOT NULL DEFAULT 0,
  carbs_grams DECIMAL(6,2) NOT NULL DEFAULT 0,
  fat_grams DECIMAL(6,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date, meal_type)
);

-- Enable RLS on consumed_meals
ALTER TABLE public.consumed_meals ENABLE ROW LEVEL SECURITY;

-- Consumed meals policies
CREATE POLICY "Users can view their own meals" ON public.consumed_meals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own meals" ON public.consumed_meals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own meals" ON public.consumed_meals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own meals" ON public.consumed_meals
  FOR DELETE USING (auth.uid() = user_id);

-- Create body_evolution table (weight/body composition tracking)
CREATE TABLE public.body_evolution (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  weight DECIMAL(5,2) NOT NULL,
  body_fat_percentage DECIMAL(4,2),
  muscle_mass DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable RLS on body_evolution
ALTER TABLE public.body_evolution ENABLE ROW LEVEL SECURITY;

-- Body evolution policies
CREATE POLICY "Users can view their own evolution" ON public.body_evolution
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own evolution" ON public.body_evolution
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own evolution" ON public.body_evolution
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own evolution" ON public.body_evolution
  FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_configurations_updated_at
  BEFORE UPDATE ON public.user_configurations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_consumed_meals_updated_at
  BEFORE UPDATE ON public.consumed_meals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();