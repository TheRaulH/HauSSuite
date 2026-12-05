import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../utils/supabaseClient'

const TeamContext = createContext(null)

/**
 * El equipo (tabla profiles) para cualquier sección que muestre o asigne personas:
 *
 *   const { team, byId } = useTeam()
 *   byId[publication.assigned_to]?.full_name
 *
 * `team` = solo personas activas (para elegir a quién asignar).
 * `byId` = todas, también las desactivadas, para poder mostrar el nombre
 * de quien tuvo una tarea aunque ya no esté en el equipo.
 *
 * Se monta dentro del login (ver AuthGate): solo carga con sesión iniciada.
 */
export function TeamProvider({ children }) {
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .order('full_name', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Error al cargar el equipo:', error)
        setPeople(data ?? [])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = useCallback(() => setReloadKey((n) => n + 1), [])

  const value = useMemo(
    () => ({
      loading,
      reload,
      team: people.filter((p) => p.is_active),
      byId: Object.fromEntries(people.map((p) => [p.id, p])),
    }),
    [people, loading, reload]
  )

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>
}

export function useTeam() {
  const ctx = useContext(TeamContext)
  if (!ctx) throw new Error('useTeam debe usarse dentro de <TeamProvider>')
  return ctx
}
