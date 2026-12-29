-- POTE · 002 · Guardar los ayudantes en un cajón privado (aplicada el 29/12/2026)
-- Supabase avisó que las funciones internas se podían llamar desde afuera.
-- Las mudamos al esquema «privado», que no se publica en la dirección de la app.
create schema if not exists privado;
grant usage on schema privado to anon, authenticated;

alter function public.mi_tipo() set schema privado;
alter function public.mi_negocio() set schema privado;
alter function public.es_admin() set schema privado;
alter function public.puede_ver_pedido(uuid) set schema privado;
alter function public.al_registrarse() set schema privado;
alter function public.al_cambiar_auto() set schema privado;
alter function public.al_cambiar_pedido() set schema privado;
alter function public.al_crear_pedido() set schema privado;
alter function public.soltar_vencidos() set schema privado;

-- Los ayudantes de las reglas: los usan las reglas, así que todos pueden ejecutarlos.
create or replace function privado.puede_ver_pedido(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pedidos x where x.id = p
    and (x.cliente_id = auth.uid() or privado.mi_negocio() = any (x.para) or privado.es_admin()))
$$;
revoke execute on all functions in schema privado from public;
grant execute on function privado.mi_tipo(), privado.mi_negocio(), privado.es_admin(), privado.puede_ver_pedido(uuid) to anon, authenticated;

-- Los botones del administrador siguen a la vista, pero preguntan al cajón privado.
create or replace function public.admin_negocio(p_id uuid, p_activo boolean, p_plan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin() then raise exception 'Solo el administrador'; end if;
  update public.negocios set activo = p_activo, plan = p_plan where id = p_id;
end $$;
create or replace function public.admin_usuario(p_id uuid, p_tipo public.tipo_usuario, p_negocio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin() then raise exception 'Solo el administrador'; end if;
  update public.perfiles set tipo = p_tipo, negocio_id = p_negocio where id = p_id;
end $$;
