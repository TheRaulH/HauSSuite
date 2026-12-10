import { useMemo, useState } from 'react'
import ReportShell from '../components/ReportShell'
import TikTokResultadosView from './TikTokResultadosView'
import { listMonths, monthLabel } from './calculations'
import { useTikTokResultados } from './useTikTokResultados'

const TIPOS = [
  { id: 'all', label: 'Todo' },
  { id: 'Video', label: 'Videos' },
  { id: 'LIVE', label: 'Lives' },
]

export default function TikTokResultadosReport() {
  const { pautas, loading, error, reload } = useTikTokResultados()
  const [elegido, setElegido] = useState('')
  const [tipo, setTipo] = useState('all')
  const [sucursal, setSucursal] = useState('all')

  const meses = useMemo(() => listMonths(pautas), [pautas])
  const mes = meses.includes(elegido) ? elegido : meses[0] // por defecto, el más reciente
  const sucursales = useMemo(() => [...new Set(pautas.map((p) => p.sucursal))].sort(), [pautas])

  // Tipo y sucursal filtran todos los meses (también la comparación y la tendencia)
  const filtradas = useMemo(
    () => pautas.filter((p) => (tipo === 'all' || p.tipo === tipo) && (sucursal === 'all' || p.sucursal === sucursal)),
    [pautas, tipo, sucursal]
  )

  const filters = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-white border border-haus-sky rounded-2xl px-4 py-3">
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Mes
        <select
          value={mes ?? ''}
          onChange={(e) => setElegido(e.target.value)}
          disabled={meses.length === 0}
          className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-haus-blue/30"
        >
          {meses.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      </label>

      <div className="inline-flex rounded-full border border-gray-300 overflow-hidden" role="group" aria-label="Tipo de pauta">
        {TIPOS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTipo(t.id)}
            aria-pressed={tipo === t.id}
            className={`px-4 py-1.5 text-sm ${tipo === t.id ? 'bg-haus-blue text-white' : 'bg-white text-gray-600 hover:bg-haus-sky'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sucursales.length > 1 && (
        <label className="flex items-center gap-2 text-sm text-gray-600">
          Sucursal
          <select
            value={sucursal}
            onChange={(e) => setSucursal(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-haus-blue/30"
          >
            <option value="all">Todas</option>
            {sucursales.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )

  return (
    <ReportShell
      title="Resultados de TikTok"
      description="Cómo nos fue en el mes con los videos y lives que impulsamos en TikTok"
      onReload={reload}
      loading={loading}
      filters={filters}
    >
      {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}
      {loading && pautas.length === 0 && !error && <p className="text-sm text-gray-500">Cargando datos…</p>}
      {!loading && !error && pautas.length === 0 && (
        <p className="text-sm text-gray-600 bg-white border border-haus-sky rounded-2xl px-4 py-3">Todavía no hay pautas registradas.</p>
      )}
      {!error && mes && <TikTokResultadosView pautas={filtradas} mes={mes} tipo={tipo} />}
    </ReportShell>
  )
}
