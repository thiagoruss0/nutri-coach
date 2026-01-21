-- Add barcode column to foods table
ALTER TABLE foods ADD COLUMN IF NOT EXISTS barcode VARCHAR(20);

-- Create index for fast barcode lookups
CREATE INDEX IF NOT EXISTS idx_foods_barcode ON foods(barcode) WHERE barcode IS NOT NULL;