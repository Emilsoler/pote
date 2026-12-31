-- POTE · 004 · Cotizaciones de seguro pedidas desde la app (por ahora, Sancor)
-- Cada vez que alguien cotiza, la función «sancor-cotizar» anota qué auto, qué pidió y qué precios salieron.
-- No se guarda nombre, DNI ni teléfono: solo el auto, el uso, el código postal y una huella del lugar
-- desde donde se pidió (sirve para frenar a quien cotiza sin parar; no es la dirección).
create table if not exists public.cotizaciones_seguro (
  id uuid primary key default gen_random_uuid(),
  creada timestamptz not null default now(),
  aseguradora text not null default 'sancor',
  modo text not null check (modo in ('prueba', 'real')),          -- prueba: precios inventados, sin llaves
  agencia_id uuid references public.negocios(id) on delete set null, -- la agencia del auto que se cotizó
  auto_id uuid references public.autos(id) on delete set null,
  pedido jsonb not null,
  coberturas jsonb not null default '[]'::jsonb,
  error text,
  ip_hash text
);
create index if not exists cotizaciones_seguro_huella on public.cotizaciones_seguro (ip_hash, creada desc);
create index if not exists cotizaciones_seguro_agencia on public.cotizaciones_seguro (agencia_id, creada desc);

alter table public.cotizaciones_seguro enable row level security;
-- Ver: la agencia, las de sus autos; el administrador, todas. Escribir: nadie desde la app,
-- solo la función con la llave de servicio (que no pasa por estas reglas).
drop policy if exists "ver cotizaciones de seguro" on public.cotizaciones_seguro;
create policy "ver cotizaciones de seguro" on public.cotizaciones_seguro for select to authenticated
  using (privado.es_admin() or agencia_id = privado.mi_negocio());
revoke insert, update, delete on public.cotizaciones_seguro from anon, authenticated;
