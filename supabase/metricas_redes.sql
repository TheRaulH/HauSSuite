-- HauSSuite · Reporte "Crecimiento de redes" · tabla de métricas mensuales
-- Ejecutar en Supabase → SQL Editor (después de auth_usuarios.sql). Se puede repetir sin problema.

create table if not exists public.metricas_redes_mensuales (
  id             serial primary key,
  periodo        date        not null check (periodo = date_trunc('month', periodo)::date), -- siempre día 1: '2026-04-01'
  red_social     varchar(30) not null check (red_social in ('facebook', 'instagram', 'tiktok')),
  metrica        varchar(40) not null check (metrica in ('seguidores', 'visualizaciones', 'interacciones', 'visitas_perfil')),
  valor          bigint      not null check (valor >= 0),
  actualizado_en timestamptz not null default now(),

  -- Clave única: permite recargar un mes sin duplicar filas
  constraint uq_periodo_red_metrica unique (periodo, red_social, metrica)
);

create index if not exists idx_metricas_periodo on public.metricas_redes_mensuales (periodo);

-- Seguridad: la web solo lee (con sesión y cuenta activa). Los datos se cargan desde el SQL Editor.
alter table public.metricas_redes_mensuales enable row level security;

drop policy if exists "metricas_redes_leer" on public.metricas_redes_mensuales;
create policy "metricas_redes_leer"
  on public.metricas_redes_mensuales
  for select
  to authenticated
  using (public.is_active_user());

revoke all on public.metricas_redes_mensuales from anon;
grant select on public.metricas_redes_mensuales to authenticated;
