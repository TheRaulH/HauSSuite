import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../utils/supabaseClient'

function explainError(error) {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return 'No se encontró la tabla retail_followers o la vista v_retail_consolidated en Supabase.'
  }
  if (error?.code === '42501') return 'Sin permisos para leer los datos de benchmarks en Supabase.'
  return error?.message || 'No se pudieron cargar los datos.'
}

function explainWriteError(error) {
  if (error?.code === '42501') {
    return 'Supabase no deja guardar desde la app: falta una política (RLS) de INSERT y UPDATE en retail_followers.'
  }
  if (error?.code === '42P10' || error?.code === '23505') {
    return 'La tabla retail_followers necesita la restricción única (analysis_date, retail_name, platform).'
  }
  if (error?.code === '23502') return 'Hay un seguidor vacío: todos los datos que se guardan deben tener un número.'
  return error?.message || 'No se pudo guardar el cierre.'
}

/** Seguidores por retail, red social y corte (tabla) + total consolidado por retail (vista). */
export function useBenchmarks() {
  const [state, setState] = useState({ rows: [], consolidated: [], loading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      supabase.from('retail_followers').select('analysis_date, retail_name, platform, followers'),
      supabase.from('v_retail_consolidated').select('*'),
    ]).then(([rowsRes, consRes]) => {
      if (cancelled) return
      const error = rowsRes.error ?? consRes.error
      if (error) {
        console.error('Benchmarks:', error)
        setState({ rows: [], consolidated: [], loading: false, error: explainError(error) })
        return
      }
      setState({
        rows: (rowsRes.data ?? []).map((r) => ({
          date: r.analysis_date, // "YYYY-MM-DD" (columna date, sin zona horaria)
          retail: r.retail_name,
          platform: r.platform,
          followers: Number(r.followers),
        })),
        consolidated: (consRes.data ?? []).map((r) => ({
          date: r.analysis_date,
          retail: r.retail_name,
          facebook: Number(r.facebook),
          instagram: Number(r.instagram),
          tiktok: Number(r.tiktok),
          total: Number(r.total_followers),
        })),
        loading: false,
        error: null,
      })
    })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }))
    setReloadKey((k) => k + 1)
  }, [])

  /**
   * Guarda (o corrige) un cierre completo. Usa el mismo ON CONFLICT que el SQL manual:
   * si ya existe el dato de ese retail, red y fecha, se actualiza el número.
   */
  const saveCut = useCallback(async (date, entries) => {
    const payload = entries.map((e) => ({
      analysis_date: date,
      retail_name: e.retail,
      platform: e.platform,
      followers: e.followers,
    }))
    const { error } = await supabase
      .from('retail_followers')
      .upsert(payload, { onConflict: 'analysis_date,retail_name,platform' })
    if (error) {
      console.error('Guardar cierre:', error)
      throw new Error(explainWriteError(error))
    }
    setReloadKey((k) => k + 1)
  }, [])

  return { ...state, reload, saveCut }
}
