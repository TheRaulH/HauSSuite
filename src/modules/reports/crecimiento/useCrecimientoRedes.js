import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../utils/supabaseClient'
import { normalizeRow } from './calculations'

function explainError(error) {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return 'Falta la tabla del reporte en Supabase. Ejecuta supabase/metricas_redes.sql en el SQL Editor.'
  }
  if (error?.code === '42501') return 'Sin permisos para leer las métricas. Revisa que tu cuenta esté activa.'
  return error?.message || 'No se pudieron cargar los datos.'
}

/** Todas las métricas mensuales de redes (son pocas filas: unas decenas por año). */
export function useCrecimientoRedes() {
  const [state, setState] = useState({ rows: [], loading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('metricas_redes_mensuales')
      .select('periodo, red_social, metrica, valor')
      .order('periodo', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error('Reporte de crecimiento:', error)
          setState({ rows: [], loading: false, error: explainError(error) })
          return
        }
        setState({ rows: (data ?? []).map(normalizeRow), loading: false, error: null })
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }))
    setReloadKey((k) => k + 1)
  }, [])

  return { ...state, reload }
}
