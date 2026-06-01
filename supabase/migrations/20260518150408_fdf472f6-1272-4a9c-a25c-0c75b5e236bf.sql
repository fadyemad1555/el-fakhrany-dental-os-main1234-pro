
-- Roles enum and table
create type public.app_role as enum ('admin', 'doctor', 'receptionist', 'accountant', 'assistant');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  unique(user_id, role)
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id = _user_id)
$$;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.raw_user_meta_data->>'phone', ''));
  insert into public.user_roles(user_id, role) values (new.id, 'assistant');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Profiles policies
create policy "Staff can view profiles" on public.profiles for select using (public.is_staff(auth.uid()));
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- user_roles policies
create policy "Staff view roles" on public.user_roles for select using (public.is_staff(auth.uid()));
create policy "Admins manage roles" on public.user_roles for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Patients
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  age int,
  gender text,
  address text,
  medical_history text,
  allergies text,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);
alter table public.patients enable row level security;
create policy "Staff manage patients" on public.patients for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- Services
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) not null default 0,
  duration_minutes int default 30,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.services enable row level security;
create policy "Staff manage services" on public.services for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

insert into public.services(name, price, duration_minutes) values
  ('تنظيف الأسنان', 300, 30),
  ('حشو', 400, 45),
  ('خلع', 250, 30),
  ('تقويم', 8000, 60),
  ('زراعة', 12000, 90),
  ('تركيب تاج', 3000, 60),
  ('علاج عصب', 1500, 60),
  ('تبييض', 2000, 60);

-- Appointments
create type public.appointment_status as enum ('confirmed','pending','completed','cancelled');
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references auth.users(id),
  service_id uuid references public.services(id),
  appointment_date date not null,
  appointment_time time not null,
  status appointment_status not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);
alter table public.appointments enable row level security;
create policy "Staff manage appointments" on public.appointments for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- Prescriptions
create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references auth.users(id),
  medicines text,
  instructions text,
  total_amount numeric(10,2) not null default 0,
  paid_amount numeric(10,2) not null default 0,
  remaining_amount numeric(10,2) generated always as (total_amount - paid_amount) stored,
  created_at timestamptz not null default now()
);
alter table public.prescriptions enable row level security;
create policy "Staff manage prescriptions" on public.prescriptions for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.prescription_services (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  service_id uuid not null references public.services(id),
  price numeric(10,2) not null
);
alter table public.prescription_services enable row level security;
create policy "Staff manage rx services" on public.prescription_services for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- Payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid references public.prescriptions(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete cascade,
  amount numeric(10,2) not null,
  method text default 'cash',
  employee_id uuid references auth.users(id),
  notes text,
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;
create policy "Staff manage payments" on public.payments for all using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
