-- POTE · 003 · Panel máster: cuentas de agencias y del administrador (aplicada el 30/12/2026)
alter table public.perfiles add column if not exists email text;
alter table public.perfiles add column if not exists clave_temporal boolean not null default false;

-- Código de un solo uso para crear la cuenta del administrador (se guarda solo su huella, nunca el código).
create table if not exists privado.codigos_alta (huella text primary key, usado timestamptz);
alter table privado.codigos_alta enable row level security;
revoke all on privado.codigos_alta from public, anon, authenticated;

create or replace function public.usar_codigo_alta(p_huella text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if exists (select 1 from public.perfiles where tipo = 'admin') then return false; end if;
  update privado.codigos_alta set usado = now() where huella = p_huella and usado is null;
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke execute on function public.usar_codigo_alta(text) from public, anon, authenticated;
grant execute on function public.usar_codigo_alta(text) to service_role;

create or replace function public.clave_definida() returns void
language sql security definer set search_path = '' as $$
  update public.perfiles set clave_temporal = false where id = auth.uid()
$$;
revoke execute on function public.clave_definida() from public, anon;
grant execute on function public.clave_definida() to authenticated;

insert into storage.buckets (id, name, public) values ('logos', 'logos', true) on conflict (id) do nothing;

-- 004: si falla la creación de la cuenta, el código vuelve a servir.
create or replace function public.devolver_codigo_alta(p_huella text) returns void
language sql security definer set search_path = '' as $$
  update privado.codigos_alta set usado = null
  where huella = p_huella and not exists (select 1 from public.perfiles where tipo = 'admin')
$$;
revoke execute on function public.devolver_codigo_alta(text) from public, anon, authenticated;
grant execute on function public.devolver_codigo_alta(text) to service_role;

-- Condiciones de la Mutual copiadas del cotizador de agencias (ajustes del 23/12/2026):
-- 60 % del valor, tasa 5 % (2021+), 6 % (2018+), 7 % (2014+; antes, 7 %), autos desde 2012,
-- hasta $ 18.000.000, redondeo $ 50.000, plazos que muestra POTE 6/12/18/24/30 (el cotizador va de 1 a 30),
-- gastos: sellado 1,2 %, arancel 0,1 % (mín. $ 13.400), contratos $ 24.500, seguro 0,1 %, administrativos $ 50,
-- cuota social $ 200, IGR 3 %. Se cargaron con execute_sql en condiciones_financiacion (id 1).
