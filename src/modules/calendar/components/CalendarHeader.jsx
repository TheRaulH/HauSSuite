import { CalendarDays, ChevronLeft, ChevronRight, Columns3, Plus } from 'lucide-react'
import { monthName, yearLabel } from '../dateHelpers'
import { ASSIGNEE_FILTERS } from '../calendarConfig'

const VIEWS = [
  { id: 'calendar', label: 'Calendario', Icon: CalendarDays },
  { id: 'kanban', label: 'Kanban', Icon: Columns3 },
]

const navButton =
  'w-9 h-9 rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-haus-sky hover:text-haus-blue flex items-center justify-center'

export default function CalendarHeader({ month, onPrev, onNext, onToday, onCreate, assigneeFilter, onAssigneeFilter, view, onView }) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onPrev} aria-label="Mes anterior" className={navButton}>
          <ChevronLeft size={18} />
        </button>
        <button type="button" onClick={onNext} aria-label="Mes siguiente" className={navButton}>
          <ChevronRight size={18} />
        </button>

        {/* KG The Fighter solo como acento: una palabra (el mes) */}
        <h2 className="text-haus-blue ml-2 flex items-baseline gap-2">
          <span className="font-kg text-3xl capitalize">{monthName(month)}</span>
          <span className="text-lg font-semibold text-gray-400">{yearLabel(month)}</span>
        </h2>

        <button
          type="button"
          onClick={onToday}
          className="ml-2 px-3 py-1.5 text-sm rounded-full border border-gray-300 text-gray-600 hover:bg-haus-sky hover:text-haus-blue"
        >
          Hoy
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div role="group" aria-label="Cambiar de vista" className="inline-flex rounded-full border border-gray-300 bg-white overflow-hidden">
          {VIEWS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => onView(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm ${
                view === id ? 'bg-haus-blue text-white' : 'text-gray-600 hover:bg-haus-sky hover:text-haus-blue'
              }`}
            >
              <Icon size={15} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Filtrar por responsable" className="inline-flex rounded-full border border-gray-300 bg-white overflow-hidden">
          {ASSIGNEE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={assigneeFilter === f.id}
              onClick={() => onAssigneeFilter(f.id)}
              className={`px-3 py-1.5 text-sm ${
                assigneeFilter === f.id ? 'bg-haus-blue text-white' : 'text-gray-600 hover:bg-haus-sky hover:text-haus-blue'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Forma de marca: rectángulo con tres esquinas redondeadas y una recta */}
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-haus-blue hover:opacity-90 rounded-full rounded-bl-none"
        >
          <Plus size={16} />
          Nueva publicación
        </button>
      </div>
    </div>
  )
}
