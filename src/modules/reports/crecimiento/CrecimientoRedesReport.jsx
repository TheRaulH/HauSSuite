import { useMemo, useState } from 'react'
import ReportShell from '../components/ReportShell'
import { NETWORKS, NetworkIcon } from '../benchmarks/networks'
import CrecimientoView from './CrecimientoView'
import { METRICS, NETWORK_IDS, listPeriods, periodLabel } from './calculations'
import { useCrecimientoRedes } from './useCrecimientoRedes'

export default function CrecimientoRedesReport() {
  const { rows, loading, error, reload } = useCrecimientoRedes()
  const [elegido, setElegido] = useState('')
  const [metrica, setMetrica] = useState('seguidores')
  const [redesElegidas, setRedesElegidas] = useState(NETWORK_IDS)

  const periods = useMemo(() => listPeriods(rows), [rows])
  // Por defecto, el mes más reciente
  const selected = periods.includes(elegido) ? elegido : periods[0]

  // Siempre queda al menos una red encendida
  function toggleRed(id) {
    setRedesElegidas((prev) => {
      if (!prev.includes(id)) return NETWORK_IDS.filter((n) => n === id || prev.includes(n))
      return prev.length > 1 ? prev.filter((n) => n !== id) : prev
    })
  }

  const filters = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-white border border-haus-sky rounded-2xl px-4 py-3">
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Mes a revisar
        <select
          value={selected ?? ''}
          onChange={(e) => setElegido(e.target.value)}
          disabled={periods.length === 0}
          className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-haus-blue/30"
        >
          {periods.map((p) => (
            <option key={p} value={p}>
              {periodLabel(p)}
            </option>
          ))}
        </select>
      </label>

      <div className="inline-flex rounded-full border border-gray-300 overflow-hidden" role="group" aria-label="Métrica">
        {METRICS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMetrica(m.id)}
            aria-pressed={metrica === m.id}
            className={`px-3.5 py-1.5 text-sm ${metrica === m.id ? 'bg-haus-blue text-white' : 'bg-white text-gray-600 hover:bg-haus-sky'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2" role="group" aria-label="Redes">
        {NETWORK_IDS.map((id) => {
          const on = redesElegidas.includes(id)
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleRed(id)}
              aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                on ? 'text-white border-transparent' : 'bg-white text-gray-500 border-gray-300 hover:bg-haus-sky'
              }`}
              style={on ? { background: NETWORKS[id].color } : undefined}
            >
              <NetworkIcon id={id} size={14} />
              {NETWORKS[id].label}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <ReportShell
      title="Crecimiento de redes"
      description="Cómo crecieron Facebook, Instagram y TikTok frente al mes anterior"
      onReload={reload}
      loading={loading}
      filters={filters}
    >
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

      {loading && rows.length === 0 && !error && <p className="text-sm text-gray-500">Cargando datos…</p>}

      {!error && !loading && rows.length === 0 && (
        <p className="text-sm text-gray-600 bg-white border border-haus-sky rounded-2xl px-4 py-3">
          Todavía no hay métricas cargadas. Carga tu CSV con supabase/metricas_redes_importar.sql.
        </p>
      )}

      {!error && selected && (
        <CrecimientoView rows={rows} periods={periods} selected={selected} metrica={metrica} redes={redesElegidas} />
      )}
    </ReportShell>
  )
}
