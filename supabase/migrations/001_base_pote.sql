-- POTE · Etapa 2 · Base de datos (aplicada al proyecto Supabase "pote" el 29/12/2026)
-- Para un proyecto NUEVO de Supabase llamado "pote", separado del gestor.
-- Cada bloque lleva una explicación en castellano simple.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Tipos de usuario: comprador, agencia, comercio, la Mutual y administrador.
-- ─────────────────────────────────────────────────────────────────────────────
create type public.tipo_usuario as enum ('comprador', 'agencia', 'comercio', 'mutual', 'admin');

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Negocios: agencias, comercios (seguros, talleres, gomerías...) y la Mutual,
--    todos en la misma libreta, cada uno con su etiqueta.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('agencia', 'comercio', 'mutual')),
  rubro text check (rubro in ('seguros', 'mecanica', 'service', 'repuestos', 'grua', 'gomeria', 'lavadero', 'detail', 'gestoria')),
  nombre text not null,
  slug text not null unique,
  descripcion text,
  direccion text,
  ciudad text not null default 'Bell Ville',
  horario text,                -- «Lun a vie 8:30–12:30 y 16–20 · Sáb 9–13», como en la maqueta
  whatsapp text,               -- donde recibe consultas
  email_avisos text,           -- donde le llegan los avisos
  desde int,                   -- año en que abrió
  logo_url text,
  etiquetas text[] not null default '{}',
  precios jsonb,               -- lista de precios de lavaderos, etc.
  plan text,                   -- Vidriera, Destacado, Premium, Socio Fundador
  activo boolean not null default false,   -- lo prende el administrador cuando firma
  creado timestamptz not null default now(),
  check ((tipo = 'comercio') = (rubro is not null))
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Perfiles: una ficha por cada persona que entra con su cuenta.
--    Dice qué tipo de usuario es y, si es agencia o comercio, de qué negocio.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  tipo public.tipo_usuario not null default 'comprador',
  negocio_id uuid references public.negocios (id) on delete set null,
  nombre text,
  whatsapp text,
  creado timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Autos: los que publica cada agencia.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.autos (
  id uuid primary key default gen_random_uuid(),
  agencia_id uuid not null references public.negocios (id) on delete cascade,
  rubro text not null check (rubro in ('hatchback', 'sedan', 'suv', 'pickup', 'utilitario')),
  marca text not null,
  modelo text not null,
  version text,
  anio int not null check (anio between 1950 and 2100),
  km int check (km >= 0),
  precio bigint check (precio > 0),       -- precio de contado, en pesos
  precio_anterior bigint,                 -- se llena solo cuando baja el precio
  bajo_en timestamptz,
  combustible text,
  caja text,
  color text,
  comentario text,
  acepta_usado boolean not null default true,
  consignacion boolean not null default false,
  puntos jsonb not null default '[]',     -- detalles marcados sobre la foto
  estado text not null default 'disponible' check (estado in ('disponible', 'reservado', 'vendido')),
  pausado boolean not null default false,
  visitas int not null default 0,
  publicado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index on public.autos (agencia_id);

-- 5. Fotos de cada auto (los archivos van en el depósito «fotos»).
create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  auto_id uuid not null references public.autos (id) on delete cascade,
  ruta text not null,          -- «<id de la agencia>/<id del auto>/frente.jpg»
  orden int not null default 0
);
create index on public.fotos (auto_id);

-- 6. Preguntas públicas sobre un auto y su respuesta.
create table public.preguntas (
  id uuid primary key default gen_random_uuid(),
  auto_id uuid not null references public.autos (id) on delete cascade,
  autor uuid references public.perfiles (id) on delete set null,
  texto text not null,
  respuesta text,
  creada timestamptz not null default now(),
  respondida timestamptz
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Pedidos: la bandeja de entrada única. Consulta, visita, apartado de 48 h,
--    oferta por el usado, crédito, seguro, turno de taller, presupuesto, etc.
--    Igual que en la maqueta: cada pedido tiene un tipo y avanza por pasos.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('consulta', 'visita', 'apartado', 'usado', 'credito', 'seguro', 'choque', 'turno', 'presupuesto', 'repuesto', 'auxilio', 'encuentro', 'tramite')),
  cliente_id uuid not null references public.perfiles (id) on delete cascade,
  para uuid[] not null,        -- a qué negocios se mandó (uno o varios)
  elegido uuid references public.negocios (id),
  auto_id uuid references public.autos (id) on delete set null,
  titulo text not null,
  datos jsonb not null default '[]',
  turno jsonb,                 -- {dia, hora}
  paso int not null default 0,
  cancelado boolean not null default false,
  motivo text,
  vence timestamptz,           -- solo para el apartado de 48 h
  creado timestamptz not null default now()
);
create index on public.pedidos using gin (para);
create index on public.pedidos (cliente_id);

-- 8. Mensajes de cada pedido (la charla entre el cliente y el negocio).
create table public.mensajes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  de_negocio uuid references public.negocios (id),   -- vacío = lo escribió el cliente
  autor uuid references public.perfiles (id) on delete set null,
  texto text not null,
  monto bigint,                -- si es una oferta o un presupuesto
  creado timestamptz not null default now()
);
create index on public.mensajes (pedido_id);

-- 9. Condiciones de financiación de la Mutual (una sola fila, la edita la Mutual).
create table public.condiciones_financiacion (
  id int primary key default 1 check (id = 1),
  habilitada boolean not null default false,
  condiciones jsonb not null default '{}',   -- tasa, plazos, % financiable, gastos: mismo formato que la maqueta
  actualizado timestamptz not null default now(),
  actualizado_por uuid references public.perfiles (id)
);
insert into public.condiciones_financiacion (id) values (1);

-- 10. Opiniones: solo de quien terminó un pedido con ese negocio.
create table public.opiniones (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null unique references public.pedidos (id) on delete cascade,
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  puntaje int not null check (puntaje between 1 and 5),
  texto text,
  creada timestamptz not null default now()
);

-- 11. Lo que pide la ley: quién aceptó qué versión de los términos y la privacidad,
--     y los pedidos de arrepentimiento y de baja (se pueden mandar sin cuenta).
create table public.aceptaciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  documento text not null check (documento in ('terminos', 'privacidad')),
  version text not null,
  aceptado timestamptz not null default now()
);
create table public.solicitudes_legales (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('arrepentimiento', 'baja')),
  usuario_id uuid references public.perfiles (id) on delete set null,
  nombre text not null,
  contacto text not null,
  detalle text,
  creada timestamptz not null default now(),
  atendida timestamptz
);

-- 12. Avisos pendientes: la cola de mails y WhatsApp para las agencias.
--     Una función los manda después (se arma en el paso de avisos).
create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  pedido_id uuid references public.pedidos (id) on delete cascade,
  canal text not null default 'mail' check (canal in ('mail', 'whatsapp')),
  enviado timestamptz,
  error text,
  creado timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Ayudantes: «¿quién soy?». Las reglas de abajo los usan.
-- ─────────────────────────────────────────────────────────────────────────────
create function public.mi_tipo() returns public.tipo_usuario
language sql stable security definer set search_path = '' as $$
  select tipo from public.perfiles where id = auth.uid()
$$;
create function public.mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select negocio_id from public.perfiles where id = auth.uid()
$$;
create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select tipo = 'admin' from public.perfiles where id = auth.uid()), false)
$$;
create function public.puede_ver_pedido(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pedidos x where x.id = p
    and (x.cliente_id = auth.uid() or public.mi_negocio() = any (x.para) or public.es_admin()))
$$;

-- Cada persona que se registra arranca como comprador.
create function public.al_registrarse() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre) values (new.id, new.raw_user_meta_data ->> 'nombre');
  return new;
end $$;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.al_registrarse();

-- Si la agencia baja el precio, se recuerda cuánto salía (la gente ve la baja).
create function public.al_cambiar_auto() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.precio is distinct from old.precio then
    if new.precio < old.precio then new.precio_anterior := old.precio; new.bajo_en := now();
    else new.precio_anterior := null; new.bajo_en := null; end if;
  end if;
  new.actualizado := now();
  return new;
end $$;
create trigger al_cambiar_auto before update on public.autos
  for each row execute function public.al_cambiar_auto();

-- Apartado: cuando la agencia dice que sí, corre el reloj de 48 h y el auto queda reservado.
-- Si se cancela, el auto vuelve a estar disponible.
create function public.al_cambiar_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo = 'apartado' and new.auto_id is not null then
    if new.paso = 1 and old.paso = 0 and not new.cancelado then
      new.vence := now() + interval '48 hours';
      update public.autos set estado = 'reservado' where id = new.auto_id;
    elsif new.cancelado and not old.cancelado and old.paso = 1 then
      update public.autos set estado = 'disponible' where id = new.auto_id and estado = 'reservado';
    end if;
  end if;
  return new;
end $$;
create trigger al_cambiar_pedido before update on public.pedidos
  for each row execute function public.al_cambiar_pedido();

-- Cada pedido nuevo deja un aviso pendiente para cada negocio que lo recibe.
create function public.al_crear_pedido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (negocio_id, pedido_id) select unnest(new.para), new.id;
  return new;
end $$;
create trigger al_crear_pedido after insert on public.pedidos
  for each row execute function public.al_crear_pedido();

-- Apartados vencidos: se liberan solos. Se programa cada 15 minutos con pg_cron:
--   select cron.schedule('soltar-vencidos', '*/15 * * * *', 'select public.soltar_vencidos()');
create function public.soltar_vencidos() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with v as (
    update public.pedidos set cancelado = true, motivo = 'Se venció el apartado'
    where tipo = 'apartado' and paso = 1 and not cancelado and vence < now()
    returning auto_id)
  select count(*) into n from v;
  return n;
end $$;
revoke execute on function public.soltar_vencidos() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Reglas de quién ve y toca qué (seguridad por fila).
-- Como el portero de un edificio: cada agencia entra solo a su departamento.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.negocios enable row level security;
alter table public.perfiles enable row level security;
alter table public.autos enable row level security;
alter table public.fotos enable row level security;
alter table public.preguntas enable row level security;
alter table public.pedidos enable row level security;
alter table public.mensajes enable row level security;
alter table public.condiciones_financiacion enable row level security;
alter table public.opiniones enable row level security;
alter table public.aceptaciones enable row level security;
alter table public.solicitudes_legales enable row level security;
alter table public.avisos enable row level security;   -- sin reglas: solo el servidor

-- Negocios: todos ven los activos; cada negocio edita su ficha; el admin, todo.
create policy "ver negocios" on public.negocios for select
  using (activo or id = public.mi_negocio() or public.es_admin());
create policy "editar mi negocio" on public.negocios for update
  using (id = public.mi_negocio() or public.es_admin())
  with check (id = public.mi_negocio() or public.es_admin());
create policy "alta y baja de negocios" on public.negocios for insert with check (public.es_admin());
create policy "borrar negocios" on public.negocios for delete using (public.es_admin());
-- Lo que solo cambia el admin (activo, plan, tipo, rubro) no lo puede tocar el negocio.
revoke update on public.negocios from authenticated;
grant update (nombre, descripcion, direccion, horario, whatsapp, email_avisos, desde, logo_url, etiquetas, precios) on public.negocios to authenticated;

-- Perfiles: cada uno ve y edita el suyo (nombre y WhatsApp); el tipo lo pone el admin.
create policy "ver mi perfil" on public.perfiles for select using (id = auth.uid() or public.es_admin());
create policy "editar mi perfil" on public.perfiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.perfiles from authenticated;
grant update (nombre, whatsapp) on public.perfiles to authenticated;
create policy "admin edita perfiles" on public.perfiles for all using (public.es_admin()) with check (public.es_admin());

-- Autos: todos ven los publicados de agencias activas; cada agencia maneja los suyos.
create policy "ver autos" on public.autos for select using (
  (not pausado and estado <> 'vendido' and exists (select 1 from public.negocios n where n.id = agencia_id and n.activo))
  or agencia_id = public.mi_negocio() or public.es_admin());
create policy "cargar mis autos" on public.autos for insert
  with check (agencia_id = public.mi_negocio() and public.mi_tipo() = 'agencia');
create policy "editar mis autos" on public.autos for update
  using (agencia_id = public.mi_negocio() or public.es_admin())
  with check (agencia_id = public.mi_negocio() or public.es_admin());
create policy "borrar mis autos" on public.autos for delete
  using (agencia_id = public.mi_negocio() or public.es_admin());

-- Fotos: se ven si se ve el auto; las maneja su agencia.
create policy "ver fotos" on public.fotos for select using (exists (select 1 from public.autos a where a.id = auto_id));
create policy "manejar mis fotos" on public.fotos for all
  using (exists (select 1 from public.autos a where a.id = auto_id and (a.agencia_id = public.mi_negocio() or public.es_admin())))
  with check (exists (select 1 from public.autos a where a.id = auto_id and (a.agencia_id = public.mi_negocio() or public.es_admin())));

-- Preguntas: públicas; pregunta quien tiene cuenta; responde la agencia del auto.
create policy "ver preguntas" on public.preguntas for select using (exists (select 1 from public.autos a where a.id = auto_id));
create policy "preguntar" on public.preguntas for insert to authenticated
  with check (autor = auth.uid() and respuesta is null);
create policy "responder" on public.preguntas for update
  using (exists (select 1 from public.autos a where a.id = auto_id and a.agencia_id = public.mi_negocio()));

-- Pedidos: los ve el cliente que lo hizo y los negocios a los que se mandó.
create policy "ver pedidos" on public.pedidos for select
  using (cliente_id = auth.uid() or public.mi_negocio() = any (para) or public.es_admin());
create policy "hacer pedidos" on public.pedidos for insert to authenticated
  with check (cliente_id = auth.uid() and paso = 0 and not cancelado);
create policy "mover pedidos" on public.pedidos for update
  using (cliente_id = auth.uid() or public.mi_negocio() = any (para) or public.es_admin());

-- Mensajes: los ve y escribe quien ve el pedido; un negocio firma con su nombre.
create policy "ver mensajes" on public.mensajes for select using (public.puede_ver_pedido(pedido_id));
create policy "escribir mensajes" on public.mensajes for insert to authenticated
  with check (public.puede_ver_pedido(pedido_id) and autor = auth.uid()
    and (de_negocio is null or de_negocio = public.mi_negocio()));

-- Condiciones de la Mutual: las ve todo el mundo (para la cuota); las cambia la Mutual o el admin.
create policy "ver condiciones" on public.condiciones_financiacion for select using (true);
create policy "cambiar condiciones" on public.condiciones_financiacion for update
  using (public.mi_tipo() in ('mutual', 'admin')) with check (public.mi_tipo() in ('mutual', 'admin'));

-- Opiniones: públicas; opina solo el cliente de un pedido terminado.
create policy "ver opiniones" on public.opiniones for select using (true);
create policy "opinar" on public.opiniones for insert to authenticated with check (
  exists (select 1 from public.pedidos p where p.id = pedido_id and p.cliente_id = auth.uid()
    and not p.cancelado and coalesce(p.elegido, p.para[1]) = negocio_id));

-- Aceptaciones: cada uno registra y ve las suyas.
create policy "aceptar" on public.aceptaciones for insert to authenticated with check (usuario_id = auth.uid());
create policy "ver mis aceptaciones" on public.aceptaciones for select using (usuario_id = auth.uid() or public.es_admin());

-- Arrepentimiento y baja: cualquiera puede pedirlos, aun sin cuenta; los lee el admin.
create policy "pedir arrepentimiento o baja" on public.solicitudes_legales for insert to anon, authenticated
  with check (usuario_id is null or usuario_id = auth.uid());
create policy "ver solicitudes legales" on public.solicitudes_legales for select using (public.es_admin());

-- ─────────────────────────────────────────────────────────────────────────────
-- Depósito de fotos: se ven públicamente; cada agencia sube solo en su carpeta.
-- ─────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true);
create policy "subir fotos de mi agencia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_negocio()::text);
create policy "cambiar fotos de mi agencia" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_negocio()::text);
create policy "borrar fotos de mi agencia" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_negocio()::text);

-- ─────────────────────────────────────────────────────────────────────────────
-- Botones del administrador: activar un negocio y decir quién es quién.
-- (Los negocios y los usuarios comunes no pueden tocar estos campos.)
-- ─────────────────────────────────────────────────────────────────────────────
create function public.admin_negocio(p_id uuid, p_activo boolean, p_plan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo el administrador'; end if;
  update public.negocios set activo = p_activo, plan = p_plan where id = p_id;
end $$;
create function public.admin_usuario(p_id uuid, p_tipo public.tipo_usuario, p_negocio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo el administrador'; end if;
  update public.perfiles set tipo = p_tipo, negocio_id = p_negocio where id = p_id;
end $$;
revoke execute on function public.admin_negocio(uuid, boolean, text), public.admin_usuario(uuid, public.tipo_usuario, uuid) from public, anon;
grant execute on function public.admin_negocio(uuid, boolean, text), public.admin_usuario(uuid, public.tipo_usuario, uuid) to authenticated;
