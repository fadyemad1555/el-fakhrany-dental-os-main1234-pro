
-- Branches table
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  address text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff view branches" ON public.branches FOR SELECT USING (public.is_staff(auth.uid()));
CREATE POLICY "Admins manage branches" ON public.branches FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Seed
INSERT INTO public.branches (code, name) VALUES
  ('gharbia', 'فرع الغربية'),
  ('mokattam', 'فرع المقطم');

-- Add branch_id to data tables
ALTER TABLE public.patients ADD COLUMN branch_id uuid REFERENCES public.branches(id);
ALTER TABLE public.appointments ADD COLUMN branch_id uuid REFERENCES public.branches(id);
ALTER TABLE public.prescriptions ADD COLUMN branch_id uuid REFERENCES public.branches(id);
ALTER TABLE public.payments ADD COLUMN branch_id uuid REFERENCES public.branches(id);
ALTER TABLE public.lab_orders ADD COLUMN branch_id uuid REFERENCES public.branches(id);

-- Backfill existing rows to Gharbia (default)
UPDATE public.patients SET branch_id = (SELECT id FROM public.branches WHERE code='gharbia') WHERE branch_id IS NULL;
UPDATE public.appointments SET branch_id = (SELECT id FROM public.branches WHERE code='gharbia') WHERE branch_id IS NULL;
UPDATE public.prescriptions SET branch_id = (SELECT id FROM public.branches WHERE code='gharbia') WHERE branch_id IS NULL;
UPDATE public.payments SET branch_id = (SELECT id FROM public.branches WHERE code='gharbia') WHERE branch_id IS NULL;
UPDATE public.lab_orders SET branch_id = (SELECT id FROM public.branches WHERE code='gharbia') WHERE branch_id IS NULL;

CREATE INDEX idx_patients_branch ON public.patients(branch_id);
CREATE INDEX idx_appointments_branch ON public.appointments(branch_id);
CREATE INDEX idx_prescriptions_branch ON public.prescriptions(branch_id);
CREATE INDEX idx_payments_branch ON public.payments(branch_id);
CREATE INDEX idx_lab_orders_branch ON public.lab_orders(branch_id);
