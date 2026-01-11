-- Create foods table for nutritional database
CREATE TABLE public.foods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  serving_size NUMERIC NOT NULL DEFAULT 100,
  serving_unit TEXT DEFAULT 'g',
  serving_description TEXT,
  calories NUMERIC NOT NULL DEFAULT 0,
  protein_grams NUMERIC NOT NULL DEFAULT 0,
  carbs_grams NUMERIC NOT NULL DEFAULT 0,
  fat_grams NUMERIC NOT NULL DEFAULT 0,
  fiber_grams NUMERIC DEFAULT 0,
  sodium_mg NUMERIC DEFAULT 0,
  source TEXT DEFAULT 'TACO',
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create meal_food_items table for items in each meal
CREATE TABLE public.meal_food_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  consumed_meal_id UUID NOT NULL REFERENCES public.consumed_meals(id) ON DELETE CASCADE,
  food_id UUID REFERENCES public.foods(id) ON DELETE SET NULL,
  food_name TEXT NOT NULL,
  quantity NUMERIC NOT NULL DEFAULT 1,
  serving_size NUMERIC NOT NULL,
  protein_grams NUMERIC NOT NULL,
  carbs_grams NUMERIC NOT NULL,
  fat_grams NUMERIC NOT NULL,
  calories NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on foods
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;

-- Foods policies: everyone can read global foods, users can manage their own
CREATE POLICY "Anyone can view global foods"
ON public.foods FOR SELECT
USING (user_id IS NULL);

CREATE POLICY "Users can view their own foods"
ON public.foods FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own foods"
ON public.foods FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own foods"
ON public.foods FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own foods"
ON public.foods FOR DELETE
USING (auth.uid() = user_id);

-- Enable RLS on meal_food_items
ALTER TABLE public.meal_food_items ENABLE ROW LEVEL SECURITY;

-- Meal food items policies: users can only manage items in their own meals
CREATE POLICY "Users can view their own meal items"
ON public.meal_food_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.consumed_meals 
    WHERE consumed_meals.id = meal_food_items.consumed_meal_id 
    AND consumed_meals.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own meal items"
ON public.meal_food_items FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.consumed_meals 
    WHERE consumed_meals.id = meal_food_items.consumed_meal_id 
    AND consumed_meals.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own meal items"
ON public.meal_food_items FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.consumed_meals 
    WHERE consumed_meals.id = meal_food_items.consumed_meal_id 
    AND consumed_meals.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their own meal items"
ON public.meal_food_items FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.consumed_meals 
    WHERE consumed_meals.id = meal_food_items.consumed_meal_id 
    AND consumed_meals.user_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX idx_foods_name ON public.foods USING gin(to_tsvector('portuguese', name));
CREATE INDEX idx_foods_category ON public.foods(category);
CREATE INDEX idx_foods_user_id ON public.foods(user_id);
CREATE INDEX idx_meal_food_items_meal_id ON public.meal_food_items(consumed_meal_id);

-- Seed with common Brazilian foods (TACO data)
INSERT INTO public.foods (name, category, serving_size, serving_unit, serving_description, calories, protein_grams, carbs_grams, fat_grams, fiber_grams, source) VALUES
-- Carnes
('Frango, peito, sem pele, grelhado', 'Carnes', 100, 'g', '1 filé médio (100g)', 159, 32.0, 0, 2.5, 0, 'TACO'),
('Frango, coxa, sem pele, cozida', 'Carnes', 100, 'g', '1 coxa média (100g)', 215, 26.8, 0, 11.5, 0, 'TACO'),
('Carne bovina, patinho, grelhado', 'Carnes', 100, 'g', '1 bife médio (100g)', 219, 35.9, 0, 7.3, 0, 'TACO'),
('Carne bovina, alcatra, grelhada', 'Carnes', 100, 'g', '1 bife médio (100g)', 235, 32.4, 0, 10.9, 0, 'TACO'),
('Carne bovina, acém, cozido', 'Carnes', 100, 'g', '1 porção (100g)', 212, 26.7, 0, 11.0, 0, 'TACO'),
('Carne suína, lombo, assado', 'Carnes', 100, 'g', '1 fatia (100g)', 210, 32.0, 0, 8.0, 0, 'TACO'),
('Peixe, tilápia, grelhada', 'Carnes', 100, 'g', '1 filé (100g)', 128, 26.2, 0, 2.7, 0, 'TACO'),
('Peixe, salmão, grelhado', 'Carnes', 100, 'g', '1 porção (100g)', 208, 28.8, 0, 9.5, 0, 'TACO'),
('Ovo, inteiro, cozido', 'Carnes', 50, 'g', '1 unidade (50g)', 73, 6.3, 0.6, 5.0, 0, 'TACO'),
('Ovo, clara, cozida', 'Carnes', 33, 'g', '1 clara (33g)', 17, 3.6, 0.2, 0, 0, 'TACO'),
-- Carboidratos
('Arroz, integral, cozido', 'Carboidratos', 100, 'g', '4 colheres de sopa (100g)', 124, 2.6, 25.8, 1.0, 2.7, 'TACO'),
('Arroz, branco, cozido', 'Carboidratos', 100, 'g', '4 colheres de sopa (100g)', 128, 2.5, 28.1, 0.2, 1.6, 'TACO'),
('Batata doce, cozida', 'Carboidratos', 100, 'g', '1 unidade média (100g)', 77, 0.6, 18.4, 0.1, 2.2, 'TACO'),
('Batata inglesa, cozida', 'Carboidratos', 100, 'g', '1 unidade média (100g)', 52, 1.2, 11.9, 0, 1.3, 'TACO'),
('Macarrão, cozido', 'Carboidratos', 100, 'g', '1 porção (100g)', 102, 3.4, 19.9, 0.5, 1.5, 'TACO'),
('Macarrão, integral, cozido', 'Carboidratos', 100, 'g', '1 porção (100g)', 124, 5.3, 23.5, 1.1, 2.9, 'TACO'),
('Pão francês', 'Carboidratos', 50, 'g', '1 unidade (50g)', 150, 4.0, 28.5, 1.5, 1.3, 'TACO'),
('Pão integral', 'Carboidratos', 50, 'g', '2 fatias (50g)', 124, 4.9, 23.1, 1.4, 3.4, 'TACO'),
('Aveia, flocos', 'Carboidratos', 30, 'g', '3 colheres de sopa (30g)', 117, 4.2, 20.1, 2.4, 2.7, 'TACO'),
('Mandioca, cozida', 'Carboidratos', 100, 'g', '2 pedaços (100g)', 125, 0.6, 30.1, 0.3, 1.6, 'TACO'),
-- Leguminosas
('Feijão preto, cozido', 'Leguminosas', 100, 'g', '1 concha média (100g)', 77, 4.5, 14.0, 0.5, 8.4, 'TACO'),
('Feijão carioca, cozido', 'Leguminosas', 100, 'g', '1 concha média (100g)', 76, 4.8, 13.6, 0.5, 8.5, 'TACO'),
('Lentilha, cozida', 'Leguminosas', 100, 'g', '1 concha média (100g)', 93, 6.3, 16.3, 0.5, 7.9, 'TACO'),
('Grão de bico, cozido', 'Leguminosas', 100, 'g', '1 concha média (100g)', 130, 6.7, 19.3, 2.0, 5.1, 'TACO'),
('Ervilha, cozida', 'Leguminosas', 100, 'g', '4 colheres de sopa (100g)', 63, 4.8, 10.6, 0.2, 5.5, 'TACO'),
-- Laticínios
('Leite integral', 'Laticínios', 200, 'ml', '1 copo (200ml)', 118, 6.4, 9.0, 6.4, 0, 'TACO'),
('Leite desnatado', 'Laticínios', 200, 'ml', '1 copo (200ml)', 62, 6.6, 9.4, 0, 0, 'TACO'),
('Iogurte natural', 'Laticínios', 170, 'g', '1 pote (170g)', 88, 5.8, 7.0, 4.2, 0, 'TACO'),
('Iogurte grego', 'Laticínios', 100, 'g', '1 pote (100g)', 90, 5.0, 4.0, 5.0, 0, 'TACO'),
('Queijo mussarela', 'Laticínios', 30, 'g', '2 fatias (30g)', 90, 6.6, 0.5, 6.9, 0, 'TACO'),
('Queijo cottage', 'Laticínios', 50, 'g', '2 colheres de sopa (50g)', 49, 6.0, 1.5, 2.0, 0, 'TACO'),
('Requeijão cremoso', 'Laticínios', 30, 'g', '1 colher de sopa (30g)', 81, 1.8, 0.6, 8.1, 0, 'TACO'),
('Whey protein (concentrado)', 'Laticínios', 30, 'g', '1 scoop (30g)', 120, 24.0, 3.0, 1.5, 0, 'custom'),
-- Frutas
('Banana prata', 'Frutas', 86, 'g', '1 unidade média (86g)', 79, 1.1, 20.3, 0.1, 1.6, 'TACO'),
('Maçã', 'Frutas', 150, 'g', '1 unidade média (150g)', 86, 0.3, 22.4, 0.4, 2.0, 'TACO'),
('Laranja', 'Frutas', 180, 'g', '1 unidade média (180g)', 70, 1.6, 16.9, 0.2, 3.1, 'TACO'),
('Mamão papaia', 'Frutas', 170, 'g', '1/2 unidade (170g)', 68, 0.9, 17.0, 0.2, 3.1, 'TACO'),
('Morango', 'Frutas', 100, 'g', '10 unidades (100g)', 30, 0.9, 6.8, 0.3, 1.7, 'TACO'),
('Abacate', 'Frutas', 100, 'g', '4 colheres de sopa (100g)', 96, 1.2, 6.0, 8.4, 6.3, 'TACO'),
('Manga', 'Frutas', 110, 'g', '1/2 unidade (110g)', 72, 0.5, 18.0, 0.3, 1.6, 'TACO'),
-- Vegetais
('Brócolis, cozido', 'Vegetais', 100, 'g', '4 ramos (100g)', 25, 2.1, 4.4, 0.3, 3.4, 'TACO'),
('Couve, refogada', 'Vegetais', 100, 'g', '3 colheres de sopa (100g)', 90, 2.9, 6.3, 6.5, 5.7, 'TACO'),
('Espinafre, cozido', 'Vegetais', 100, 'g', '4 colheres de sopa (100g)', 21, 2.1, 2.6, 0.2, 2.5, 'TACO'),
('Cenoura, cozida', 'Vegetais', 100, 'g', '4 colheres de sopa (100g)', 30, 0.8, 6.7, 0.2, 2.6, 'TACO'),
('Tomate', 'Vegetais', 100, 'g', '1 unidade média (100g)', 15, 1.1, 3.1, 0.2, 1.2, 'TACO'),
('Pepino', 'Vegetais', 100, 'g', '1/2 unidade (100g)', 10, 0.9, 2.0, 0, 1.1, 'TACO'),
('Alface', 'Vegetais', 50, 'g', '3 folhas (50g)', 6, 0.7, 1.0, 0.1, 0.5, 'TACO'),
-- Oleaginosas
('Amendoim torrado', 'Oleaginosas', 30, 'g', '1 punhado (30g)', 177, 7.8, 6.0, 14.1, 2.5, 'TACO'),
('Castanha de caju', 'Oleaginosas', 30, 'g', '10 unidades (30g)', 171, 5.4, 9.0, 13.2, 1.0, 'TACO'),
('Castanha do pará', 'Oleaginosas', 15, 'g', '3 unidades (15g)', 99, 2.1, 1.8, 10.1, 1.1, 'TACO'),
('Amêndoas', 'Oleaginosas', 30, 'g', '15 unidades (30g)', 173, 6.4, 6.5, 14.4, 3.7, 'TACO'),
('Nozes', 'Oleaginosas', 30, 'g', '6 metades (30g)', 196, 4.3, 4.1, 19.2, 2.0, 'TACO'),
-- Outros
('Azeite de oliva', 'Óleos', 13, 'ml', '1 colher de sopa (13ml)', 117, 0, 0, 13.0, 0, 'TACO'),
('Manteiga', 'Óleos', 10, 'g', '1 colher de chá (10g)', 72, 0.1, 0, 8.1, 0, 'TACO'),
('Mel', 'Outros', 21, 'g', '1 colher de sopa (21g)', 64, 0.1, 17.0, 0, 0, 'TACO'),
('Açúcar refinado', 'Outros', 10, 'g', '1 colher de sobremesa (10g)', 39, 0, 10.0, 0, 0, 'TACO');