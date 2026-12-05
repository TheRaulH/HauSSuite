import { useEffect, useState } from 'react'
import { ArrowRight, ListChecks } from 'lucide-react'
import { supabase } from '../../../utils/supabaseClient'
import { useAuth } from '../../../auth/AuthContext'
import { Card, Chip, EmptyBox, StepHeading } from '../../../suite/ui'
import { STATUS_BY_ID, STATUSES } from '../calendarConfig'
import { shortDate, toDateKey } from '../dateHelpers'

const MAX_ROWS = 6

/** Las publicaciones del calendario que la persona tomó y todavía no están finalizadas. */
export default function MyTasksCard() {
  const { user } = useAuth()
  const [state, setState] = useState({ status: 'loading', rows: [] })

  useEffect(() => {
    let cancelled = false
    supabase
      .from('publications')
      .select('id, title, scheduled_date, status')
      .eq('assigned_to', user.id)
      .eq('is_published', false)
      .neq('status', 'ready')
      .order('scheduled_date', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Error al cargar mis tareas:', error)
        setState({ status: error ? 'error' : 'ready', rows: data ?? [] })
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  const { status, rows } = state
  const today = toDateKey(new Date())
  const counts = STATUSES.filter((s) => s.id !== 'ready')
    .map((s) => ({ ...s, count: rows.filter((r) => r.status === s.id).length }))
    .filter((s) => s.count > 0)

  return (
    <Card>
      <StepHeading
        title="Mis tareas pendientes"
        hint="Las publicaciones que tomaste y aún no están finalizadas."
        aside={status === 'ready' ? <Chip tone="blue">{rows.length}</Chip> : null}
      />

      {status === 'loading' && <p className="text-sm text-gray-500">Cargando…</p>}
      {status === 'error' && <p className="text-sm text-red-600">No se pudieron cargar tus tareas.</p>}

      {status === 'ready' && rows.length === 0 && (
        <EmptyBox icon={ListChecks} className="py-6">
          No tienes tareas pendientes. Toma una desde el calendario con “Me encargo yo”.
        </EmptyBox>
      )}

      {status === 'ready' && rows.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {counts.map((s) => (
              <span key={s.id} className={`rounded px-2 py-0.5 text-xs ${s.chip}`}>
                {s.label} {s.count}
              </span>
            ))}
          </div>

          <ul className="flex flex-col divide-y divide-haus-sky">
            {rows.slice(0, MAX_ROWS).map((row) => {
              const overdue = row.scheduled_date < today
              return (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800">{row.title}</p>
                    <p className={`text-xs ${overdue ? 'font-medium text-[#a14400]' : 'text-gray-500'}`}>
                      {overdue ? 'Atrasada · ' : ''}
                      {shortDate(row.scheduled_date)}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded px-1.5 py-px text-[10px] ${STATUS_BY_ID[row.status].chip}`}>
                    {STATUS_BY_ID[row.status].label}
                  </span>
                </li>
              )
            })}
          </ul>
          {rows.length > MAX_ROWS && <p className="text-xs text-gray-500">y {rows.length - MAX_ROWS} más…</p>}
        </>
      )}

      <a
        href="#/calendario/kanban"
        className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-haus-blue underline-offset-2 hover:underline"
      >
        Ver en el Kanban
        <ArrowRight size={15} aria-hidden />
      </a>
    </Card>
  )
}
