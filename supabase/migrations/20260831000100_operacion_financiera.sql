-- Metaly: dominio operativo y financiero.
-- Aplicar con: npx supabase db push (cuando el proyecto remoto esté ACTIVE_HEALTHY).

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('ADMIN', 'INVERSOR');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.periodo_estado as enum ('ABIERTO', 'CERRADO');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.tipo_operacion as enum ('ESTANDAR', 'ESPECIAL');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.pedido_estado as enum ('COMPLETADO', 'PENDIENTE');
exception when duplicate_object then null; end $$;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre_completo varchar(150) not null,
  email varchar(150) not null unique,
  password_hash varchar(255),
  rol public.app_role not null default 'INVERSOR',
  porcentaje_participacion numeric(5,2) not null default 0 check (porcentaje_participacion between 0 and 100),
  estado boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.periodos_caja (
  id uuid primary key default gen_random_uuid(),
  codigo_periodo varchar(20) not null unique,
  fecha_inicio timestamptz not null default now(),
  fecha_cierre timestamptz,
  fondo_inicial numeric(15,2) not null default 15000000,
  efectivo_teorico numeric(15,2),
  efectivo_real_fisico numeric(15,2),
  diferencia_faltante numeric(15,2),
  estado public.periodo_estado not null default 'ABIERTO',
  cerrado_por_user_id uuid references public.users(id),
  created_at timestamptz not null default now(),
  constraint cierre_consistente check ((estado = 'ABIERTO' and fecha_cierre is null) or (estado = 'CERRADO' and fecha_cierre is not null))
);

create unique index if not exists one_open_period on public.periodos_caja (estado) where estado = 'ABIERTO';

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_caja(id),
  tipo_operacion public.tipo_operacion not null default 'ESTANDAR',
  kilos numeric(10,2) not null default 0 check (kilos >= 0),
  precio_compra_unitario numeric(12,2) check (precio_compra_unitario is null or precio_compra_unitario >= 0),
  precio_venta_unitario numeric(12,2) check (precio_venta_unitario is null or precio_venta_unitario >= 0),
  monto_compra_total numeric(15,2) not null default 0 check (monto_compra_total >= 0),
  monto_venta_total numeric(15,2) check (monto_venta_total is null or monto_venta_total >= 0),
  ganancia_bruta numeric(15,2),
  cliente_proveedor varchar(150),
  es_saldo_inicial boolean not null default false,
  estado public.pedido_estado not null default 'PENDIENTE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gastos_perdidas (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_caja(id),
  concepto varchar(200) not null,
  monto numeric(12,2) not null check (monto >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.liquidaciones_socios (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_caja(id),
  socio_id uuid not null references public.users(id),
  parte_frecuencia varchar(50) not null,
  monto_liquidado numeric(15,2) not null check (monto_liquidado >= 0),
  created_at timestamptz not null default now(),
  unique(periodo_id, socio_id)
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.users(id),
  accion varchar(100) not null,
  tabla_afectada varchar(50) not null,
  datos_anteriores jsonb,
  datos_nuevos jsonb,
  ip_address varchar(45),
  created_at timestamptz not null default now()
);

-- Compatibilidad con el prototipo existente: conserva perfiles y facturas si ya existen.
do $$
declare
  open_period uuid;
begin
  if to_regclass('public.profiles') is not null then
    execute $sql$
      insert into public.users (id, nombre_completo, email, rol, porcentaje_participacion)
      select p.id, coalesce(p.nombre, 'Usuario'), coalesce(u.email, p.id::text || '@sin-correo.local'),
             case when lower(coalesce(p.role::text, 'investor')) = 'admin' then 'ADMIN'::public.app_role else 'INVERSOR'::public.app_role end,
             0
      from public.profiles p
      left join auth.users u on u.id = p.id
      on conflict (id) do nothing
    $sql$;
  end if;
  if to_regclass('public.facturas') is not null then
    insert into public.periodos_caja (codigo_periodo, fondo_inicial)
    values ('PER-LEGACY', 15000000)
    on conflict (codigo_periodo) do nothing;
    select id into open_period from public.periodos_caja where codigo_periodo = 'PER-LEGACY';
    execute $sql$
      insert into public.pedidos (id, periodo_id, tipo_operacion, kilos, precio_compra_unitario,
        precio_venta_unitario, monto_compra_total, monto_venta_total, ganancia_bruta, estado, created_at)
      select f.id, $1, 'ESTANDAR'::public.tipo_operacion, f.kilos_comprados, f.valor_unidad_compra,
        nullif(f.valor_unidad_venta, 0), f.kilos_comprados * f.valor_unidad_compra,
        case when f.estado::text = 'cobrada' then f.kilos_comprados * f.valor_unidad_venta end,
        case when f.estado::text = 'cobrada' then f.kilos_comprados * (f.valor_unidad_venta - f.valor_unidad_compra) end,
        case when f.estado::text = 'cobrada' then 'COMPLETADO'::public.pedido_estado else 'PENDIENTE'::public.pedido_estado end,
        coalesce(f.fecha, now())
      from public.facturas f
      on conflict (id) do nothing
    $sql$ using open_period;
  end if;
end $$;

create index if not exists pedidos_periodo_idx on public.pedidos(periodo_id);
create index if not exists gastos_periodo_idx on public.gastos_perdidas(periodo_id);
create index if not exists audit_user_created_idx on public.audit_logs(user_id, created_at desc);

create or replace function public.app_user_role()
returns public.app_role language sql stable security definer set search_path = public
as $$ select rol from public.users where id = auth.uid() and estado = true limit 1 $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.app_user_role() = 'ADMIN', false) $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists users_touch_updated_at on public.users;
create trigger users_touch_updated_at before update on public.users for each row execute function public.touch_updated_at();
drop trigger if exists pedidos_touch_updated_at on public.pedidos;
create trigger pedidos_touch_updated_at before update on public.pedidos for each row execute function public.touch_updated_at();

create or replace function public.audit_row_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.audit_logs(user_id, accion, tabla_afectada, datos_anteriores, datos_nuevos)
  values (auth.uid(), tg_op, tg_table_name, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

drop trigger if exists pedidos_audit on public.pedidos;
create trigger pedidos_audit after insert or update or delete on public.pedidos for each row execute function public.audit_row_change();
drop trigger if exists gastos_audit on public.gastos_perdidas;
create trigger gastos_audit after insert or update or delete on public.gastos_perdidas for each row execute function public.audit_row_change();
drop trigger if exists periodos_audit on public.periodos_caja;
create trigger periodos_audit after insert or update or delete on public.periodos_caja for each row execute function public.audit_row_change();

alter table public.users enable row level security;
alter table public.periodos_caja enable row level security;
alter table public.pedidos enable row level security;
alter table public.gastos_perdidas enable row level security;
alter table public.liquidaciones_socios enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists users_self_read on public.users;
create policy users_self_read on public.users for select using (id = auth.uid() or public.is_admin());
drop policy if exists users_admin_write on public.users;
create policy users_admin_write on public.users for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists periodos_read on public.periodos_caja;
create policy periodos_read on public.periodos_caja for select using (auth.uid() is not null);
drop policy if exists periodos_admin_write on public.periodos_caja;
create policy periodos_admin_write on public.periodos_caja for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists pedidos_read on public.pedidos;
create policy pedidos_read on public.pedidos for select using (auth.uid() is not null);
drop policy if exists pedidos_admin_write on public.pedidos;
create policy pedidos_admin_write on public.pedidos for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists gastos_read on public.gastos_perdidas;
create policy gastos_read on public.gastos_perdidas for select using (auth.uid() is not null);
drop policy if exists gastos_admin_write on public.gastos_perdidas;
create policy gastos_admin_write on public.gastos_perdidas for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists liquidaciones_read on public.liquidaciones_socios;
create policy liquidaciones_read on public.liquidaciones_socios for select using (socio_id = auth.uid() or public.is_admin());
drop policy if exists liquidaciones_admin_write on public.liquidaciones_socios;
create policy liquidaciones_admin_write on public.liquidaciones_socios for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists audit_admin_read on public.audit_logs;
create policy audit_admin_read on public.audit_logs for select using (public.is_admin());

grant usage on schema public to authenticated;
grant select on public.users, public.periodos_caja, public.pedidos, public.gastos_perdidas, public.liquidaciones_socios to authenticated;
grant insert, update, delete on public.users, public.periodos_caja, public.pedidos, public.gastos_perdidas, public.liquidaciones_socios to authenticated;
grant select on public.audit_logs to authenticated;
