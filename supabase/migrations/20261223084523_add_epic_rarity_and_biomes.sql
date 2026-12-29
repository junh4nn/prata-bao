-- Adds the Epic rarity and biome tagging to items, and moves drop rates out of
-- the database. The matching item rows live in supabase/seed.sql.

-- 1. Allow the Epic Rarity
ALTER TABLE public.items DROP CONSTRAINT items_rarity_check;
ALTER TABLE public.items ADD CONSTRAINT items_rarity_check
    CHECK (rarity = ANY (ARRAY['Common', 'Rare', 'Epic', 'Legendary']::text[]));

-- 2. Add the Biome Column
-- Every item that exists before this migration is coastal, so the default fills
-- those rows correctly. It is then dropped so new items must state their biome.
ALTER TABLE public.items ADD COLUMN biome text NOT NULL DEFAULT 'Coastal'
    CONSTRAINT items_biome_check CHECK (biome = ANY (ARRAY['Coastal', 'Desert']::text[]));
ALTER TABLE public.items ALTER COLUMN biome DROP DEFAULT;

-- 3. Constrain the Type Column (previously nullable and unchecked)
ALTER TABLE public.items ALTER COLUMN type SET NOT NULL;
ALTER TABLE public.items ADD CONSTRAINT items_type_check
    CHECK (type = ANY (ARRAY['Flora', 'Fauna']::text[]));

-- 4. Drop Per-Item Weights
-- The backend now rolls a rarity tier first, then picks evenly within that tier.
ALTER TABLE public.items DROP COLUMN weight;
