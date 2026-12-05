/**
 * Catálogos del calendario. Los textos y colores salen de acá: para agregar un
 * propósito o cambiar un color, solo se edita este archivo.
 *
 * Colores según la línea gráfica de Hauscenter: azul de base, naranja solo para
 * lo comercial/urgente, verde oliva para lo emocional (entretenimiento).
 */

export const POST_TYPES = [
  { id: 'photo', label: 'Foto' },
  { id: 'video', label: 'Video' },
]

export const POST_SUBTYPES = [
  { id: 'single', label: 'Individual' },
  { id: 'carousel', label: 'Carrusel' },
]

export const PRIORITIES = [
  {
    id: 'A',
    label: 'Alta',
    hint: 'Lanzamientos y promociones con fecha límite: tiene que salir.',
    border: 'border-l-haus-orange',
    badge: 'bg-haus-orange text-white',
  },
  {
    id: 'B',
    label: 'Media',
    hint: 'Contenido regular planificado para el día.',
    border: 'border-l-haus-blue',
    badge: 'bg-haus-blue text-white',
  },
  {
    id: 'C',
    label: 'Baja',
    hint: 'Atemporal: se puede mover sin perder valor.',
    border: 'border-l-slate-300',
    badge: 'bg-haus-sky text-haus-blue',
  },
]

export const PURPOSES = [
  { id: 'comercial', label: 'Comercial', dot: 'bg-haus-orange', bar: '#E76100' },
  { id: 'autoridad', label: 'Autoridad', dot: 'bg-haus-blue', bar: '#123B64' },
  { id: 'entretenimiento', label: 'Entretenimiento', dot: 'bg-haus-olive', bar: '#7C8861' },
]

/**
 * Estado de producción de una publicación (campo `status`).
 * Flujo: Borrador → En revisión → Correcciones → (vuelve a En revisión) → Finalizado.
 * "Finalizado" (ready) es lo mismo que "listo y publicado": ver stageOf / stageChanges.
 */
export const STATUSES = [
  { id: 'draft', label: 'Borrador', chip: 'bg-gray-100 text-gray-600' },
  { id: 'review', label: 'En revisión', chip: 'bg-haus-sand text-haus-blue' },
  { id: 'changes', label: 'Correcciones', chip: 'bg-haus-orange/15 text-[#a14400]' },
  { id: 'ready', label: 'Finalizado', chip: 'bg-haus-blue text-white' },
]

/** Columnas del tablero Kanban, en orden. `done` junta ready + publicada. */
export const KANBAN_COLUMNS = [
  { id: 'draft', label: 'Borrador', hint: 'Se está armando la idea o el diseño.', dot: 'bg-gray-400' },
  { id: 'review', label: 'En revisión', hint: 'Esperando la revisión.', dot: 'bg-haus-blue' },
  { id: 'changes', label: 'Correcciones', hint: 'La revisión pidió ajustes.', dot: 'bg-haus-orange' },
  { id: 'done', label: 'Finalizado', hint: 'Listo y publicado.', dot: 'bg-haus-olive' },
]

/** En qué columna del tablero está una publicación. */
export function stageOf(p) {
  return p.is_published || p.status === 'ready' ? 'done' : p.status
}

/**
 * Cambios que hay que guardar para llevar una publicación a una columna.
 * Finalizado = ready + publicada; salir de Finalizado la deja sin publicar.
 */
export function stageChanges(p, stage) {
  if (stage === 'done') return { status: 'ready', is_published: true }
  const changes = { status: stage }
  if (p.is_published) changes.is_published = false
  return changes
}

/** Cambios del check "publicada" de las tarjetas: se mantiene sincronizado con el estado. */
export function publishToggleChanges(p) {
  if (p.is_published) {
    // Al despublicar vuelve a revisión (si estaba Finalizada); si no, conserva su etapa
    return { is_published: false, status: p.status === 'ready' ? 'review' : p.status }
  }
  return { is_published: true, status: 'ready' }
}

/** Filtro por responsable del calendario. */
export const ASSIGNEE_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'mine', label: 'Mis tareas' },
  { id: 'free', label: 'Sin responsable' },
]

export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((p) => [p.id, p]))
export const PURPOSE_BY_ID = Object.fromEntries(PURPOSES.map((p) => [p.id, p]))
export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s]))

export function emptyPublication(scheduledDate, status = 'draft') {
  return {
    title: '',
    description: '',
    post_type: 'photo',
    post_subtype: 'single',
    priority: 'B',
    purpose: [],
    scheduled_date: scheduledDate,
    is_published: false,
    status,
    extra_fields: {},
  }
}
