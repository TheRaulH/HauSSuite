import { useMemo, useState } from 'react'
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { KANBAN_COLUMNS, PRIORITIES, stageOf } from '../calendarConfig'
import PublicationCard, { PublicationCardView } from './PublicationCard'

const priorityOrder = Object.fromEntries(PRIORITIES.map((p, i) => [p.id, i]))

// Las tarjetas del tablero: con fecha, sin repetir el estado (lo dice la columna) y sin atenuar lo publicado
const CARD_VIEW = { showDate: true, hideStatus: true, fadePublished: false }

function KanbanColumn({ column, publications, onCreate, onOpen, onTogglePublished, onClaim }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <section
      ref={setNodeRef}
      aria-label={`Columna ${column.label}`}
      className={`flex min-h-[26rem] w-72 shrink-0 flex-col gap-3 rounded-3xl rounded-bl-none border p-3 transition-colors md:w-auto md:min-w-0 md:flex-1 ${
        isOver ? 'border-haus-blue bg-haus-sky' : 'border-haus-sky bg-haus-cream/60'
      }`}
    >
      <header className="flex flex-col gap-0.5 px-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${column.dot}`} />
            <h3 className="truncate text-sm font-semibold text-haus-blue">{column.label}</h3>
            <span
              className="rounded-full border border-haus-sky bg-white px-2 py-px text-xs text-gray-600"
              aria-label={`${publications.length} publicaciones`}
            >
              {publications.length}
            </span>
          </div>
          {onCreate && (
            <button
              type="button"
              onClick={() => onCreate(column.id)}
              aria-label={`Nueva publicación en ${column.label}`}
              title="Nueva publicación"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-500 outline-none hover:bg-white hover:text-haus-blue focus-visible:ring-2 focus-visible:ring-haus-blue/40"
            >
              <Plus size={15} aria-hidden />
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500">{column.hint}</p>
      </header>

      <div className="flex min-h-24 flex-col gap-2">
        {publications.map((p) => (
          <PublicationCard
            key={p.id}
            publication={p}
            onOpen={onOpen}
            onTogglePublished={onTogglePublished}
            onClaim={onClaim}
            {...CARD_VIEW}
          />
        ))}
        {publications.length === 0 && (
          <p className="rounded-2xl rounded-bl-none border-2 border-dashed border-haus-sky px-3 py-6 text-center text-xs text-gray-400">
            Arrastra una publicación hasta aquí
          </p>
        )}
      </div>
    </section>
  )
}

/**
 * Tablero Kanban de producción: una columna por etapa; se arrastra la tarjeta a la
 * columna siguiente (o a una anterior si hay que corregir).
 *  · `items`: todas las publicaciones cargadas (para saber cuál se arrastra).
 *  · `visibleItems`: las que pasan el filtro por responsable.
 *  · `onMoveStage(publication, stage)`: guarda el cambio de etapa.
 *  · `onCreate(stage)`: nueva publicación directamente en esa columna.
 */
export default function KanbanBoard({ items, visibleItems, onMoveStage, onCreate, onOpen, onTogglePublished, onClaim }) {
  const [activeId, setActiveId] = useState(null)

  // Igual que en el calendario: un clic abre la tarjeta; arrastra solo si se mueve (ratón)
  // o se mantiene presionada (táctil, para no pelear con el scroll).
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  )

  // Dentro de cada columna: lo más urgente primero y, a igual prioridad, lo que vence antes.
  // (Lo finalizado va al revés: lo más reciente arriba.)
  const byStage = useMemo(() => {
    const map = Object.fromEntries(KANBAN_COLUMNS.map((c) => [c.id, []]))
    for (const p of visibleItems) map[stageOf(p)]?.push(p)
    for (const [stage, list] of Object.entries(map)) {
      list.sort((a, b) =>
        stage === 'done'
          ? b.scheduled_date.localeCompare(a.scheduled_date)
          : priorityOrder[a.priority] - priorityOrder[b.priority] || a.scheduled_date.localeCompare(b.scheduled_date)
      )
    }
    return map
  }, [visibleItems])

  const activePublication = items.find((p) => p.id === activeId) ?? null

  function handleDragEnd({ active, over }) {
    setActiveId(null)
    if (!over) return
    const publication = items.find((p) => p.id === active.id)
    if (publication && stageOf(publication) !== over.id) onMoveStage(publication, over.id)
  }

  return (
    <div className="overflow-x-auto pb-2">
      <DndContext
        sensors={sensors}
        onDragStart={({ active }) => setActiveId(active.id)}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex items-stretch gap-4 md:min-w-[960px]">
          {KANBAN_COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              publications={byStage[column.id]}
              // No se crea una publicación directamente como "ya publicada"
              onCreate={column.id === 'done' ? undefined : onCreate}
              onOpen={onOpen}
              onTogglePublished={onTogglePublished}
              onClaim={onClaim}
            />
          ))}
        </div>

        <DragOverlay>
          {activePublication ? <PublicationCardView publication={activePublication} isOverlay {...CARD_VIEW} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
