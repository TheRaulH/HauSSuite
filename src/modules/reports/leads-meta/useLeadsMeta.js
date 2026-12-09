import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../utils/supabaseClient'
import { normalizeRow } from './calculations'

const PAGE = 1000 // Supabase devuelve máximo 1.000 filas por consulta

function explainError(error) {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return 'Falta la tabla del reporte en Supabase. Ejecuta supabase/meta_ads_rendimiento_diario.sql en el SQL Editor.'
  }
  if (error?.code === '42501') return 'Sin permisos para leer los datos de Meta Ads. Revisa que tu cuenta esté activa.'
  return error?.message || 'No se pudieron cargar los datos.'
}

async function fetchAll() {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('meta_ads_rendimiento_diario')
      .select(
        'id, fecha_reporte, nombre_conjunto_anuncios_original, sucursal, sucursal_nombre, resultados, monto_gastado_bob, impresiones, alcance'
      )
      .order('fecha_reporte', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) return { error }
    rows.push(...data)
    if (data.length < PAGE) return { data: rows }
  }
}

/** Todas las filas diarias de Meta Ads (conjunto de anuncios × día). */
export function useLeadsMeta() {
  const [state, setState] = useState({ rows: [], loading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchAll().then(({ data, error }) => {
      if (cancelled) return
      if (error) {
        console.error('Reporte de leads Meta Ads:', error)
        setState({ rows: [], loading: false, error: explainError(error) })
        return
      }
      setState({ rows: data.map(normalizeRow), loading: false, error: null })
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
