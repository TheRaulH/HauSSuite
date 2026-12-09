import { useMemo, useState } from 'react'
import ReportShell from '../components/ReportShell'
import LeadsMetaView from './LeadsMetaView'
import { listSucursales } from './calculations'
import { useLeadsMeta } from './useLeadsMeta'

const field =
  'text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-haus-blue/30'

export default function LeadsMetaReport() {
  const { rows, loading, error, reload } = useLeadsMeta()
  const [sucursal, setSucursal] = useState('all')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  const sucursales = useMemo(() => listSucursales(rows), [rows])
  const limites = useMemo(() => {
    const fechas = rows.map((r) => r.fecha).sort()
    return { min: fechas[0] ?? '', max: fechas[fechas.length - 1] ?? '' }
  }, [rows])

  const filtradas = useMemo(
    () =>
      rows.filter((r) => {
        if (sucursal !== 'all' && r.sucursal !== sucursal) return false
        if (desde && r.fecha < desde) return false
        if (hasta && r.fecha > hasta) return false
        return true
      }),
    [rows, sucursal, desde, hasta]
  )

  const filters = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-white border border-haus-sky rounded-2xl px-4 py-3">
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Sucursal
        <select value={sucursal} onChange={(e) => setSucursal(e.target.value)} disabled={sucursales.length === 0} className={field}>
          <option value="all">Todas</option>
          {sucursales.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Desde
        <input type="date" value={desde} min={limites.min} max={limites.max} onChange={(e) => setDesde(e.target.value)} className={field} />
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Hasta
        <input type="date" value={hasta} min={limites.min} max={limites.max} onChange={(e) => setHasta(e.target.value)} className={field} />
      </label>
      {(desde || hasta || sucursal !== 'all') && (
        <button
          type="button"
          onClick={() => {
            setDesde('')
            setHasta('')
            setSucursal('all')
          }}
          className="text-sm text-gray-400 hover:text-gray-600"
        >
          Quitar filtros
        </button>
      )}
    </div>
  )

  return (
    <ReportShell
      title="Leads diarios de Meta Ads"
      description="Cuántos leads trajeron los anuncios de Meta cada día, cuánto costaron y en qué sucursal"
      onReload={reload}
      loading={loading}
      filters={filters}
    >
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

      {loading && rows.length === 0 && !error && <p className="text-sm text-gray-500">Cargando datos…</p>}

      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-gray-600 bg-white border border-haus-sky rounded-2xl px-4 py-3">
          Todavía no hay datos cargados. Importa tu CSV en la tabla meta_ads_rendimiento_diario desde Supabase.
        </p>
      )}

      {!error && rows.length > 0 && <LeadsMetaView rows={filtradas} />}
    </ReportShell>
  )
}
