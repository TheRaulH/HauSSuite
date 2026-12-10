import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../utils/supabaseClient'
import { normalizePauta } from './calculations'

function explainError(error) {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return 'Falta la vista v_reporte_pauta en Supabase. Ejecuta supabase/reportes_pauta_tiktok.sql en el SQL Editor.'
  }
  if (error?.code === '42501') return 'Sin permisos para leer los datos del reporte en Supabase.'
  return error?.message || 'No se pudieron cargar los datos.'
}

/** Todas las pautas (videos y lives) con su inversión y resultados, desde la vista v_reporte_pauta. */
export function useTikTokResultados() {
  const [state, setState] = useState({ pautas: [], loading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('v_reporte_pauta')
      .select('*')
      .order('fecha_hora', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error('Resultados de TikTok:', error)
          setState({ pautas: [], loading: false, error: explainError(error) })
          return
        }
        setState({ pautas: (data ?? []).map(normalizePauta), loading: false, error: null })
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
