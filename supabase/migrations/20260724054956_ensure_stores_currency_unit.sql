ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS currency_unit TEXT NOT NULL DEFAULT 'CAD'
  CHECK (currency_unit IN ('KRW', 'USD', 'JPY', 'EUR', 'CAD', 'AUD'));

COMMENT ON COLUMN public.stores.currency_unit IS
  'Currency used for labor cost and schedule summaries.';
