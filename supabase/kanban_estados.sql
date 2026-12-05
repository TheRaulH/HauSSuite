-- HauSSuite · Calendario de contenidos · Vista Kanban
-- Ejecutar una vez en Supabase → SQL Editor. Se puede volver a ejecutar sin problema.
--
-- Agrega la etapa "Correcciones" al estado de producción de cada publicación:
--   draft (Borrador) → review (En revisión) → changes (Correcciones) → review → ready (Finalizado)
--
-- "Finalizado" en el tablero = status 'ready' y/o publicada (is_published). El tablero las
-- mantiene sincronizadas: mover a Finalizado marca ready + publicada, y sacarla de ahí la
-- deja sin publicar (el trigger publications_before_write borra entonces published_at).

alter table public.publications
  drop constraint if exists publications_status_check;

alter table public.publications
  add constraint publications_status_check
  check (status in ('draft', 'review', 'changes', 'ready'));

-- Publicaciones que ya figuraban como publicadas pero con otro estado: quedan Finalizadas
-- (así el tablero y el calendario cuentan lo mismo).
update public.publications
set status = 'ready'
where is_published and status <> 'ready';
