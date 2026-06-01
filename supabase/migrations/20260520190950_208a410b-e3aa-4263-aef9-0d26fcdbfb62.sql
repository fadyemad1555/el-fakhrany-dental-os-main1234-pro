
-- 1) Prescription type
DO $$ BEGIN
  CREATE TYPE public.prescription_type AS ENUM ('services', 'medication');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.prescriptions
  ADD COLUMN IF NOT EXISTS type public.prescription_type NOT NULL DEFAULT 'services';

-- 2) Extend roles
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'doctor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'receptionist';

-- 3) Lab orders
CREATE TABLE IF NOT EXISTS public.lab_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL,
  lab_name text NOT NULL,
  work_type text NOT NULL,
  tooth_number text,
  shade text,
  sent_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  status text NOT NULL DEFAULT 'pending',
  cost numeric NOT NULL DEFAULT 0,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage lab_orders" ON public.lab_orders;
CREATE POLICY "Staff manage lab_orders" ON public.lab_orders
  FOR ALL USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
