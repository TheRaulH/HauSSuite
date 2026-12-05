import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../utils/supabaseClient'

const TABLE = 'publications'

function formatError(error) {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return 'La tabla "publications" no existe todavía. Ejecuta supabase/calendar_publications.sql en Supabase.'
  }
  if (error?.code === 'PGRST301' || error?.code === 'PGRST303') {
    return 'Tu sesión venció. Cierra sesión y vuelve a entrar.'
  }
  if (error?.code === '42703') {
    return 'Falta la columna de responsable. Ejecuta supabase/auth_usuarios.sql en Supabase.'
  }
  if (error?.code === '42501') {
    return 'Sin permisos en Supabase para esta tabla. Revisa que tu cuenta esté activa y las políticas (RLS).'
  }
  return error?.message || 'Ocurrió un error inesperado.'
}

/**
 * Publicaciones entre dos fechas (YYYY-MM-DD, inclusive): solo se descarga lo
 * que se ve en la grilla del mes, no toda la tabla.
 *
 * `includePending` (tablero Kanban): suma también lo que quedó sin terminar en fechas
 * anteriores al rango (no publicado y sin estado Finalizado), para que una tarea
 * atrasada no desaparezca del tablero al cambiar de mes.
 *
 * Todas las escrituras son optimistas: la pantalla cambia al instante y, si
 * Supabase rechaza el cambio, se vuelve al estado anterior y se muestra el error.
 */
export function usePublications(from, to, { includePending = false } = {}) {
  const key = `${from}|${to}|${includePending}`
  const [data, setData] = useState({ key: null, items: [] })
  const [error, setError] = useState(null)

  const itemsRef = useRef([])
  useEffect(() => {
    itemsRef.current = data.items
  }, [data.items])

  useEffect(() => {
    let cancelled = false

    let query = supabase.from(TABLE).select('*')
    query = includePending
      ? query.or(
          `and(scheduled_date.gte.${from},scheduled_date.lte.${to}),` +
            `and(scheduled_date.lt.${from},is_published.eq.false,status.neq.ready)`
        )
      : query.gte('scheduled_date', from).lte('scheduled_date', to)

    query
      .order('created_at', { ascending: true })
      .then(({ data: rows, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) {
          console.error('Error al cargar publicaciones:', fetchError)
          setError(formatError(fetchError))
          setData((prev) => ({ ...prev, key }))
          return
        }
        setError(null)
        setData({ key, items: rows ?? [] })
      })

    return () => {
      cancelled = true
    }
  }, [from, to, includePending, key])

  const loading = data.key !== key

  const replaceItem = useCallback((id, next) => {
    setData((prev) => ({ ...prev, items: prev.items.map((p) => (p.id === id ? next : p)) }))
  }, [])

  const create = useCallback(async (values) => {
    setError(null)
    const { data: row, error: insertError } = await supabase.from(TABLE).insert(values).select().single()
    if (insertError) {
      console.error(insertError)
      setError(formatError(insertError))
      return null
    }
    setData((prev) => ({ ...prev, items: [...prev.items, row] }))
    return row
  }, [])

  const update = useCallback(
    async (id, changes) => {
      const previous = itemsRef.current.find((p) => p.id === id)
      if (!previous) return null

      setError(null)
      const optimistic = { ...previous, ...changes }
      if ('is_published' in changes) {
        // La fecha real la pone un trigger en la base; acá solo se anticipa en pantalla.
        optimistic.published_at = changes.is_published
          ? (previous.published_at ?? new Date().toISOString())
          : null
      }
      replaceItem(id, optimistic)

      const { data: row, error: updateError } = await supabase
        .from(TABLE)
        .update(changes)
        .eq('id', id)
        .select()
        .single()

      if (updateError) {
        console.error(updateError)
        replaceItem(id, previous)
        setError(formatError(updateError))
        return null
      }
      replaceItem(id, row)
      return row
    },
    [replaceItem]
  )

  /**
   * Cambia el responsable de una publicación (userId = null la deja libre).
   * `onlyIfFree`: "tomarla" solo funciona si nadie la tiene todavía; el filtro va en la
   * propia consulta, así si dos personas la toman a la vez, solo una se la queda.
   * Las reglas de quién puede asignar a quién las hace cumplir la base (trigger).
   */
  const setAssignee = useCallback(
    async (id, userId, { onlyIfFree = false } = {}) => {
      const previous = itemsRef.current.find((p) => p.id === id)
      if (!previous) return null

      setError(null)
      replaceItem(id, {
        ...previous,
        assigned_to: userId,
        assigned_at: userId ? new Date().toISOString() : null,
      })

      let query = supabase.from(TABLE).update({ assigned_to: userId }).eq('id', id)
      if (onlyIfFree) query = query.is('assigned_to', null)
      const { data: rows, error: updateError } = await query.select()

      if (updateError) {
        console.error(updateError)
        replaceItem(id, previous)
        setError(formatError(updateError))
        return null
      }

      if (!rows || rows.length === 0) {
        // Nadie fue modificado: otra persona la tomó antes (o la publicación ya no existe)
        const { data: fresh } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle()
        if (fresh) replaceItem(id, fresh)
        else setData((prev) => ({ ...prev, items: prev.items.filter((p) => p.id !== id) }))
        setError(fresh?.assigned_to ? 'Otra persona ya tomó esta tarea.' : 'No se pudo asignar la tarea.')
        return null
      }

      replaceItem(id, rows[0])
      return rows[0]
    },
    [replaceItem]
  )

  const claim = useCallback((id, userId) => setAssignee(id, userId, { onlyIfFree: true }), [setAssignee])
  const release = useCallback((id) => setAssignee(id, null), [setAssignee])

  /** Reprogramar = cambiar scheduled_date (lo usa el arrastrar y soltar). */
  const move = useCallback((id, dateKey) => update(id, { scheduled_date: dateKey }), [update])

  const remove = useCallback(async (id) => {
    const previous = itemsRef.current.find((p) => p.id === id)
    if (!previous) return false

    setError(null)
    setData((prev) => ({ ...prev, items: prev.items.filter((p) => p.id !== id) }))

    const { error: deleteError } = await supabase.from(TABLE).delete().eq('id', id)
    if (deleteError) {
      console.error(deleteError)
      setData((prev) => ({ ...prev, items: [...prev.items, previous] }))
      setError(formatError(deleteError))
      return false
    }
    return true
  }, [])

  return {
    items: data.items,
    loading,
    error,
    clearError: () => setError(null),
    create,
    update,
    move,
    remove,
    claim,
    release,
    assign: setAssignee,
  }
}
