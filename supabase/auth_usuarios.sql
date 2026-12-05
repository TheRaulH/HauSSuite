-- HauSSuite · Usuarios y sesión (Supabase Auth)
-- Ejecutar una vez en Supabase → SQL Editor (después de calendar_publications.sql).
-- Se puede volver a ejecutar sin problema: no duplica nada.
--
-- Qué hace:
--   1) Crea public.profiles: una fila por usuario (nombre, rol, activo). Es la tabla
--      que cualquier sección nueva de la suite usa para saber "quién es quién".
--   2) La llena sola cuando alguien se registra, y a los usuarios que ya existían.
--   3) Agrega a publications el campo de responsable (assigned_to) y quién la creó.
--   4) Cambia la seguridad (RLS): solo usuarios con sesión y cuenta activa entran.
--
-- ⚠ Al ejecutarlo, la versión SIN login deja de poder leer "publications".
--   Publica primero la nueva versión de la web y luego corre este script.
--
-- Para otra tabla nueva con usuarios, el patrón es:
--   created_by  uuid references public.profiles(id) on delete set null default auth.uid()
--   + política:  using (public.is_active_user()) with check (public.is_active_user())

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Perfiles
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text not null default '' check (char_length(full_name) <= 80),
  role       text not null default 'member' check (role in ('admin', 'member')),
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Funciones auxiliares (las usan las políticas de TODAS las tablas)
--    security definer: leen profiles sin chocar con su propia RLS.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role = 'admin'
  );
$$;

revoke all on function public.is_active_user() from public, anon;
revoke all on function public.is_admin()       from public, anon;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_admin()       to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) Crear el perfil automáticamente al registrarse
--    · La primera persona que se registra queda como admin; el resto, member.
--    · v_allowed_domains: si lo llenas (ej. array['hauscenter.com.bo']) solo se
--      pueden registrar correos de esos dominios. Vacío = cualquier correo.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed_domains text[] := array[]::text[];
  v_name text;
  v_role text := 'member';
begin
  if cardinality(v_allowed_domains) > 0
     and lower(split_part(new.email, '@', 2)) <> all (v_allowed_domains) then
    raise exception 'Registro no permitido para este correo';
  end if;

  v_name := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
  if v_name = '' then
    v_name := split_part(new.email, '@', 1);
  end if;

  if not exists (select 1 from public.profiles where role = 'admin') then
    v_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, v_name, v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuarios que ya existían antes de este script
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  u.email,
  left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)), 80),
  'member'
from auth.users u
on conflict (id) do nothing;

-- Si todavía no hay ningún admin, el usuario más antiguo lo es
update public.profiles
set role = 'admin'
where id = (select id from public.profiles order by created_at asc limit 1)
  and not exists (select 1 from public.profiles where role = 'admin');

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) Protección de profiles: cada quien edita SU nombre; rol, estado y correo
--    solo los cambia un admin (o tú desde el SQL Editor / panel de Supabase).
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.profiles_guard()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id        := old.id;
    new.email     := old.email;
    new.role      := old.role;
    new.is_active := old.is_active;
  end if;
  new.full_name  := left(btrim(new.full_name), 80);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.profiles_guard();

alter table public.profiles enable row level security;

drop policy if exists "profiles_ver"        on public.profiles;
drop policy if exists "profiles_actualizar" on public.profiles;

-- Se ve el propio perfil siempre (así la web puede avisar "cuenta desactivada")
-- y los de todo el equipo mientras la cuenta esté activa.
create policy "profiles_ver"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_active_user());

create policy "profiles_actualizar"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Sin políticas de insert/delete: los perfiles nacen del trigger y mueren con el usuario.
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5) Calendario de contenidos: responsable de cada publicación
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.publications
  add column if not exists assigned_to uuid references public.profiles (id) on delete set null,
  add column if not exists assigned_at timestamptz,
  add column if not exists created_by  uuid references public.profiles (id) on delete set null default auth.uid();

create index if not exists publications_assigned_to_idx on public.publications (assigned_to);

-- Reglas de asignación, aplicadas en la base (no solo en la pantalla):
--   · Un miembro solo puede asignarse la tarea a sí mismo, y solo si está libre.
--   · Puede soltar su propia tarea, pero no la de otra persona.
--   · Un admin puede asignar o reasignar a cualquiera.
--   · assigned_at y created_by los pone la base; el navegador no puede falsearlos.
create or replace function public.publications_assignment_guard()
returns trigger
language plpgsql
as $$
declare
  v_uid uuid := auth.uid();
  v_orphan boolean;
begin
  if tg_op = 'INSERT' then
    if v_uid is not null then
      new.created_by := v_uid;
      if new.assigned_to is not null and new.assigned_to <> v_uid and not public.is_admin() then
        raise exception 'Solo puedes asignarte tareas a ti mismo.';
      end if;
    end if;
    new.assigned_at := case when new.assigned_to is null then null else now() end;
    return new;
  end if;

  -- UPDATE
  -- created_by no se puede cambiar. Única excepción: si el creador ya no existe, la FK
  -- "on delete set null" tiene que poder dejarlo en null.
  if old.created_by is not null and not exists (select 1 from public.profiles where id = old.created_by) then
    new.created_by := null;
  else
    new.created_by := old.created_by;
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    -- Responsable que ya no existe (usuario eliminado): la tarea se considera libre
    v_orphan := old.assigned_to is not null
                and not exists (select 1 from public.profiles where id = old.assigned_to);

    if v_uid is not null and not v_orphan and not public.is_admin() then
      if new.assigned_to is not null and new.assigned_to <> v_uid then
        raise exception 'Solo puedes asignarte tareas a ti mismo.';
      end if;
      if old.assigned_to is not null and old.assigned_to <> v_uid then
        raise exception 'Esta tarea ya la tiene otra persona.';
      end if;
    end if;
    new.assigned_at := case when new.assigned_to is null then null else now() end;
  else
    new.assigned_at := old.assigned_at;
  end if;

  return new;
end;
$$;

drop trigger if exists publications_assignment_guard on public.publications;
create trigger publications_assignment_guard
  before insert or update on public.publications
  for each row execute function public.publications_assignment_guard();

-- Seguridad de publications: fuera el acceso anónimo, entra el equipo con sesión.
alter table public.publications enable row level security;

drop policy if exists "publications_acceso_total" on public.publications;
drop policy if exists "publications_equipo"       on public.publications;

create policy "publications_equipo"
  on public.publications
  for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

revoke all on public.publications from anon;
grant select, insert, update, delete on public.publications to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6) OPCIONAL · Cerrar también el resto de la suite
--    El login de la web solo "tapa" la pantalla: los datos de una tabla siguen
--    abiertos mientras su política (o sus permisos) permita a "anon". Hoy esto
--    aplica a tus otras tablas y vistas (catálogo, pauta de TikTok, benchmarks).
--    Cuando quieras cerrarlas, descomenta y ajusta los nombres. Las VISTAS
--    se cierran con revoke (no tienen RLS propia).
-- ─────────────────────────────────────────────────────────────────────────────
-- alter table public.<tabla> enable row level security;
-- drop policy if exists "<tabla>_equipo" on public.<tabla>;
-- create policy "<tabla>_equipo" on public.<tabla>
--   for all to authenticated
--   using (public.is_active_user()) with check (public.is_active_user());
-- revoke all on public.<tabla> from anon;
--
-- revoke select on public.v_reporte_pauta            from anon;
-- revoke select on public.v_reporte_ventas_sin_pauta from anon;
-- revoke select on public.v_retail_consolidated      from anon;

-- ─────────────────────────────────────────────────────────────────────────────
-- Administración desde aquí (SQL Editor)
-- ─────────────────────────────────────────────────────────────────────────────
-- Ver el equipo:
--   select email, full_name, role, is_active from public.profiles order by created_at;
-- Hacer admin a alguien:
--   update public.profiles set role = 'admin' where email = 'persona@correo.com';
-- Desactivar a alguien que ya no trabaja en el equipo (no entra más):
--   update public.profiles set is_active = false where email = 'persona@correo.com';
