-- ============================================================================
-- Seguimiento de Préstamo — Esquema PostgreSQL + RLS + Storage + Realtime
-- Ejecutar una sola vez en el SQL Editor de Supabase
-- ============================================================================

create table if not exists public.loan_config (
  id text primary key default 'default',
  principal numeric(12, 2) not null default 6000.00,
  interest_rate numeric(6, 4) not null default 0.0500,
  fixed_installment numeric(12, 2) not null default 500.00,
  pin_enabled boolean not null default true,
  access_pin text not null default '1234' check (char_length(access_pin) = 4),
  borrower_name text not null default 'Préstamo Personal',
  updated_at timestamptz not null default now()
);

create table if not exists public.installments (
  number integer primary key check (number >= 1),
  initial_debt numeric(12, 2) not null,
  interest numeric(12, 2) not null,
  capital numeric(12, 2) not null,
  total_installment numeric(12, 2) not null,
  status text not null check (status in ('PAID', 'NEXT', 'PENDING')),
  paid_date text null,
  operation_code text null,
  receipt_url text null,
  paid_amount numeric(12, 2) null,
  updated_at timestamptz not null default now()
);

-- Permisos explícitos de esquema y tablas para la Data API (PostgREST)
grant usage on schema public to anon, authenticated;
grant select on table public.loan_config to anon, authenticated;
grant select on table public.installments to anon, authenticated;
grant insert, update, delete on table public.loan_config to authenticated;
grant insert, update, delete on table public.installments to authenticated;

-- Habilitar Row Level Security (RLS)
alter table public.loan_config enable row level security;
alter table public.installments enable row level security;

-- Lectura pública (Vista Deudor en `/` es de solo lectura)
drop policy if exists "Public read loan_config" on public.loan_config;
create policy "Public read loan_config"
  on public.loan_config for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read installments" on public.installments;
create policy "Public read installments"
  on public.installments for select
  to anon, authenticated
  using (true);

-- Escritura exclusiva para Administrador autenticado
drop policy if exists "Authenticated admin write loan_config" on public.loan_config;
create policy "Authenticated admin write loan_config"
  on public.loan_config for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin write installments" on public.installments;
create policy "Authenticated admin write installments"
  on public.installments for all
  to authenticated
  using (true)
  with check (true);

-- Bucket de Storage para comprobantes (PNG/JPG/WEBP)
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

drop policy if exists "Public read receipts bucket" on storage.objects;
create policy "Public read receipts bucket"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'receipts');

drop policy if exists "Authenticated upload receipts" on storage.objects;
create policy "Authenticated upload receipts"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'receipts');

drop policy if exists "Authenticated update receipts" on storage.objects;
create policy "Authenticated update receipts"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'receipts');

drop policy if exists "Authenticated delete receipts" on storage.objects;
create policy "Authenticated delete receipts"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'receipts');

-- Publicación Realtime para sincronización en vivo entre dispositivos
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'loan_config'
  ) then
    alter publication supabase_realtime add table public.loan_config;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'installments'
  ) then
    alter publication supabase_realtime add table public.installments;
  end if;
end $$;

-- Seed inicial opcional (si se ejecuta al crear el proyecto, la vista `/` ya muestra las 19 cuotas)
insert into public.loan_config (id, principal, interest_rate, fixed_installment, pin_enabled, access_pin, borrower_name)
values ('default', 6000.00, 0.0500, 500.00, true, '1234', 'Préstamo Personal')
on conflict (id) do nothing;

insert into public.installments (number, initial_debt, interest, capital, total_installment, status)
values
  (1, 6000.00, 300.00, 200.00, 500.00, 'NEXT'),
  (2, 5800.00, 290.00, 210.00, 500.00, 'PENDING'),
  (3, 5590.00, 279.50, 220.50, 500.00, 'PENDING'),
  (4, 5369.50, 268.48, 231.52, 500.00, 'PENDING'),
  (5, 5137.98, 256.90, 243.10, 500.00, 'PENDING'),
  (6, 4894.88, 244.74, 255.26, 500.00, 'PENDING'),
  (7, 4639.62, 231.98, 268.02, 500.00, 'PENDING'),
  (8, 4371.60, 218.58, 281.42, 500.00, 'PENDING'),
  (9, 4090.18, 204.51, 295.49, 500.00, 'PENDING'),
  (10, 3794.69, 189.73, 310.27, 500.00, 'PENDING'),
  (11, 3484.42, 174.22, 325.78, 500.00, 'PENDING'),
  (12, 3158.64, 157.93, 342.07, 500.00, 'PENDING'),
  (13, 2816.57, 140.83, 359.17, 500.00, 'PENDING'),
  (14, 2457.40, 122.87, 377.13, 500.00, 'PENDING'),
  (15, 2080.27, 104.01, 395.99, 500.00, 'PENDING'),
  (16, 1684.28, 84.21, 415.79, 500.00, 'PENDING'),
  (17, 1268.49, 63.42, 436.58, 500.00, 'PENDING'),
  (18, 831.91, 41.60, 458.40, 500.00, 'PENDING'),
  (19, 373.51, 18.68, 373.51, 392.19, 'PENDING')
on conflict (number) do nothing;
