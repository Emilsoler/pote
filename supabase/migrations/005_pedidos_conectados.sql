-- POTE · 005 · Pedidos conectados entre teléfonos (31/12/2026)
-- Solo agrega: columnas nuevas, dos botones (funciones) y la fila de la Mutual. No borra nada.

-- 1. El comprador puede pedir sin crear una cuenta: deja su nombre y WhatsApp, y su teléfono guarda una
--    "llave" del pedido (como el ticket de la tintorería). En la base queda solo la huella de esa llave.
alter table public.pedidos alter column cliente_id drop not null;
alter table public.pedidos
  add column if not exists cliente_nombre text,
  add column if not exists cliente_whatsapp text,
  add column if not exists llave_huella text,
  add column if not exists visto_por uuid[] not null default '{}',   -- qué negocios ya lo abrieron ("Recibido")
  add column if not exists cierra timestamptz,                       -- hasta cuándo se reciben ofertas por el usado
  add column if not exists extra jsonb not null default '{}',        -- detalles chicos del pedido (precio, cantidad...)
  add column if not exists actualizado timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_con_dueno') then
    alter table public.pedidos add constraint pedidos_con_dueno check (cliente_id is not null or llave_huella is not null);
  end if;
end $$;
create index if not exists pedidos_actualizado on public.pedidos (actualizado desc);

-- 2. Cada mensaje nuevo o cambio "mueve" el pedido: así cada lado sabe que hay novedades.
create or replace function privado.pedido_tocado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'mensajes' then
    update public.pedidos set actualizado = now() where id = new.pedido_id;
    return new;
  end if;
  new.actualizado := now();
  -- Un negocio no puede cambiar lo que escribió el cliente (ni a quién se lo mandó, salvo con "dejar_pedido").
  if auth.role() = 'authenticated' and not privado.es_admin() and old.cliente_id is distinct from auth.uid()
     and coalesce(current_setting('pote.dejar', true), '') <> '1' then
    new.tipo := old.tipo; new.cliente_id := old.cliente_id; new.cliente_nombre := old.cliente_nombre;
    new.cliente_whatsapp := old.cliente_whatsapp; new.llave_huella := old.llave_huella; new.titulo := old.titulo;
    new.datos := old.datos; new.auto_id := old.auto_id; new.creado := old.creado; new.para := old.para; new.extra := old.extra;
  end if;
  return new;
end $$;
revoke execute on function privado.pedido_tocado() from public, anon, authenticated;
drop trigger if exists pedido_tocado on public.pedidos;
create trigger pedido_tocado before update on public.pedidos for each row execute function privado.pedido_tocado();
drop trigger if exists mensaje_toca_pedido on public.mensajes;
create trigger mensaje_toca_pedido after insert on public.mensajes for each row execute function privado.pedido_tocado();

-- 3. "Lo vi": el negocio abre el pedido y el cliente ve que le llegó.
create or replace function public.marcar_visto(p uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n uuid := privado.mi_negocio();
begin
  if n is null then return; end if;
  update public.pedidos set visto_por = array_append(visto_por, n)
   where id = p and n = any (para) and not (n = any (visto_por));
end $$;

-- 4. "No lo puedo tomar": si se mandó a varios, el negocio sale de la lista; si era el único, se cierra.
create or replace function public.dejar_pedido(p uuid, p_nombre text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare n uuid := privado.mi_negocio(); x public.pedidos;
begin
  select * into x from public.pedidos where id = p and n = any (para);
  if not found then raise exception 'Este pedido no es tuyo'; end if;
  perform set_config('pote.dejar', '1', true);
  insert into public.mensajes (pedido_id, de_negocio, autor, texto) values (p, n, auth.uid(), 'Esta vez no lo podemos tomar. ¡Gracias por escribirnos!');
  if array_length(x.para, 1) > 1 and x.elegido is null then
    update public.pedidos set para = array_remove(para, n),
      elegido = case when array_length(array_remove(para, n), 1) = 1 and tipo not in ('usado', 'seguro', 'presupuesto') then (array_remove(para, n))[1] else null end
     where id = p;
  else
    update public.pedidos set cancelado = true, motivo = coalesce(nullif(p_nombre, ''), 'El negocio') || ' no lo puede tomar' where id = p;
  end if;
end $$;
revoke execute on function public.marcar_visto(uuid), public.dejar_pedido(uuid, text) from public, anon;
grant execute on function public.marcar_visto(uuid), public.dejar_pedido(uuid, text) to authenticated;

-- 5. La Mutual como negocio (para que los créditos le lleguen a su panel, con su cuenta).
insert into public.negocios (tipo, nombre, slug, descripcion, direccion, horario, activo, plan)
select 'mutual', 'Mutual Bell', 'mutual-bell', 'Financia autos en cuotas.', 'Bell Ville', 'Lun a vie 8–13', true, 'Prueba'
where not exists (select 1 from public.negocios where tipo = 'mutual');
