-- CORREÇÃO DE SEGURANÇA: Tornar bucket de fotos de progresso PRIVADO
-- Fotos de progresso corporal são dados pessoais sensíveis

-- 1. Tornar o bucket privado
UPDATE storage.buckets 
SET public = false 
WHERE id = 'progress-photos';

-- 2. Remover policy de SELECT pública e criar policy restrita ao dono
DROP POLICY IF EXISTS "Users can view all progress photos" ON storage.objects;

CREATE POLICY "Users can view their own progress photos"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'progress-photos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 3. Adicionar coluna file_path para armazenar caminho do arquivo
-- (mais seguro que armazenar URL completa)
ALTER TABLE public.progress_photos 
ADD COLUMN IF NOT EXISTS file_path TEXT;

-- 4. Migrar dados existentes: extrair caminho da URL para file_path
UPDATE public.progress_photos 
SET file_path = REGEXP_REPLACE(
  photo_url, 
  '^.*/progress-photos/([^?]+).*$', 
  '\1'
)
WHERE file_path IS NULL 
  AND photo_url IS NOT NULL 
  AND photo_url LIKE '%/progress-photos/%';