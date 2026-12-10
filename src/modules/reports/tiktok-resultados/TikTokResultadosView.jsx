import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowDown, ArrowUp } from 'lucide-react'
import ChartCard from '../components/ChartCard'
import { formatBs, formatGrowth, formatInt, formatNumber, formatPct } from '../format'
import { buildDaily, buildHighlights, buildTrend, change, describeMonth, monthLabel, monthName, shiftMonth, summarize } from './calculations'
import { DailyChart, TrendChart } from './charts'

const UP = '#4b5636'
const DOWN = '#a14400'

const TREND_METRICS = [
  { key: 'espectadores', label: 'Personas alcanzadas' },
  { key: 'nuevosSeguidores', label: 'Seguidores nuevos' },
  { key: 'interacciones', label: 'Interacciones' },
  { key: 'inversionBs', label: 'Inversión', money: true },
]

/** ▲ +12,3% vs septiembre. mode: 'up-good' | 'down-good' (costos) | 'neutral' (inversión). */
function Delta({ delta, prevLabel, mode = 'up-good' }) {
  if (!delta) return <span className="text-gray-400">Sin pautas en {prevLabel}</span>
  if (delta.diff == null) return <span className="text-gray-400">Sin dato en {prevLabel}</span>
  if (delta.diff === 0) return <span className="text-gray-500">Igual que en {prevLabel}</span>

  const up = delta.diff > 0
  const good = mode === 'neutral' ? null : mode === 'up-good' ? up : !up
  const color = good == null ? '#4b5563' : good ? UP : DOWN
  return (
    <span>
      <span className="font-medium" style={{ color }}>
        {up ? '▲' : '▼'} {delta.pct != null ? formatGrowth(delta.pct) : ''}
      </span>
      <span className="text-gray-500"> vs {prevLabel}</span>
    </span>
  )
}

function Kpi({ label, value, hint, delta, prevLabel, mode }) {
  return (
    <div className="rounded-2xl border border-haus-sky bg-white p-4 flex flex-col gap-1">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold leading-tight text-haus-blue">{value}</p>
      <p className="text-xs">
        <Delta delta={delta} prevLabel={prevLabel} mode={mode} />
      </p>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

function HighlightCard({ title, pauta, value }) {
  return (
    <div className="rounded-2xl border border-haus-sky bg-white p-4 flex flex-col gap-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{title}</p>
      {pauta ? (
        <>
          <p className="font-semibold text-haus-blue leading-snug line-clamp-2" title={pauta.titulo}>
            {pauta.titulo}
          </p>
          <p className="text-xs text-gray-500">
            {pauta.tipo === 'LIVE' ? 'Live' : 'Video'} · {format(pauta.fecha, 'd MMM', { locale: es })}
          </p>
          <p className="text-lg font-bold text-haus-blue">{value}</p>
        </>
      ) : (
        <p className="text-sm text-gray-400">Sin datos suficientes este mes.</p>
      )}
    </div>
  )
}

const dash = <span className="text-gray-400">—</span>

/** Videos y lives lado a lado (solo cuando se están viendo los dos tipos). */
function TypeComparison({ videos, lives }) {
  const rows = [
    ['Pautas', (s) => formatInt(s.n)],
    ['Inversión', (s) => formatBs(s.inversionBs)],
    ['Personas alcanzadas', (s) => formatInt(s.espectadores)],
    ['Costo por persona', (s) => (s.costoPorEspectador != null ? formatBs(s.costoPorEspectador, { decimals: 2 }) : '—')],
    ['Interacciones', (s) => formatInt(s.interacciones)],
    ['Seguidores nuevos', (s) => formatInt(s.nuevosSeguidores)],
    ['Costo por seguidor', (s) => (s.costoPorSeguidor != null ? formatBs(s.costoPorSeguidor, { decimals: 2 }) : '—')],
    ['Visitas al perfil', (s) => formatInt(s.visitasPerfil)],
    ['Tiempo promedio de visualización', (s) => (s.tiempoPromedioSeg != null ? `${formatNumber(s.tiempoPromedioSeg, 1)} s` : '—')],
    ['Ventas facturadas', (s) => formatBs(s.facturadoBs)],
  ]
  return (
    <section className="bg-white border border-haus-sky rounded-3xl rounded-bl-none p-5 flex flex-col gap-3">
      <div>
        <h3 className="font-semibold text-haus-blue">Videos frente a lives</h3>
        <p className="text-sm text-gray-500">Qué dejó cada tipo de pauta en el mes.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="border-b border-haus-sky text-xs text-gray-500">
              <th className="py-2 pr-3 text-left font-medium" />
              <th className="py-2 px-3 text-right font-medium">Videos</th>
              <th className="py-2 pl-3 text-right font-medium">Lives</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, fn]) => (
              <tr key={label} className="border-b border-gray-100">
                <td className="py-2 pr-3 text-gray-600">{label}</td>
                <td className="py-2 px-3 text-right tabular-nums">{videos.n > 0 ? fn(videos) : dash}</td>
                <td className="py-2 pl-3 text-right tabular-nums">{lives.n > 0 ? fn(lives) : dash}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

const COLUMNS = [
  { key: 'fecha', label: 'Fecha', get: (p) => p.fecha.getTime() },
  { key: 'titulo', label: 'Pauta', get: (p) => p.titulo.toLowerCase(), left: true },
  { key: 'inversionBs', label: 'Inversión', get: (p) => p.inversionBs },
  { key: 'espectadores', label: 'Personas alcanzadas', get: (p) => p.espectadores },
  { key: 'costo', label: 'Costo por persona', get: (p) => (p.espectadores > 0 ? p.inversionBs / p.espectadores : null) },
  { key: 'interacciones', label: 'Interacciones', get: (p) => p.interacciones },
  { key: 'nuevosSeguidores', label: 'Seguidores nuevos', get: (p) => p.nuevosSeguidores },
  { key: 'visitasPerfil', label: 'Visitas al perfil', get: (p) => p.visitasPerfil },
  { key: 'facturadoBs', label: 'Ventas', get: (p) => p.facturadoBs },
]

/** Todas las pautas del mes; se ordena tocando el título de cada columna. */
function PautasTable({ pautas }) {
  const [sort, setSort] = useState({ key: 'fecha', dir: 'desc' })

  const rows = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key)
    const sign = sort.dir === 'asc' ? 1 : -1
    return [...pautas].sort((a, b) => {
      const va = col.get(a)
      const vb = col.get(b)
      if (va == null && vb == null) return 0
      if (va == null) return 1 // sin dato siempre al final
      if (vb == null) return -1
      return va < vb ? -sign : va > vb ? sign : 0
    })
  }, [pautas, sort])

  function toggle(key) {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'titulo' ? 'asc' : 'desc' }))
  }

  return (
    <section className="bg-white border border-haus-sky rounded-3xl rounded-bl-none p-5 flex flex-col gap-3">
      <div>
        <h3 className="font-semibold text-haus-blue">Detalle de las pautas del mes</h3>
        <p className="text-sm text-gray-500">Toca el título de una columna para ordenar.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs text-gray-500">
              {COLUMNS.map((c) => (
                <th key={c.key} className={`py-2 pr-3 font-medium ${c.left ? 'text-left' : 'text-right first:text-left'}`} aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" onClick={() => toggle(c.key)} className="inline-flex items-center gap-1 hover:text-haus-blue">
                    {c.label}
                    {sort.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-gray-100">
                <td className="py-2 pr-3 whitespace-nowrap text-gray-600">{format(p.fecha, 'd MMM · HH:mm', { locale: es })}</td>
                <td className="py-2 pr-3 max-w-[280px]">
                  <span className="mr-2 inline-block rounded-full bg-haus-sky px-2 py-0.5 align-middle text-[10px] font-medium text-haus-blue">
                    {p.tipo === 'LIVE' ? 'Live' : 'Video'}
                  </span>
                  <span className="align-middle" title={p.titulo}>
                    {p.titulo}
                  </span>
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatBs(p.inversionBs)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatInt(p.espectadores)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">
                  {p.espectadores > 0 ? formatBs(p.inversionBs / p.espectadores, { decimals: 2 }) : '—'}
                </td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatInt(p.interacciones)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatInt(p.nuevosSeguidores)}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{formatInt(p.visitasPerfil)}</td>
                <td className="py-2 text-right tabular-nums">{p.facturadoBs > 0 ? formatBs(p.facturadoBs) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/**
 * Parte visual del reporte.
 *  · `pautas`: todas las que pasan los filtros de tipo y sucursal (de todos los meses).
 *  · `mes`: 'yyyy-MM' elegido.
 */
export default function TikTokResultadosView({ pautas, mes, tipo }) {
  const prevMes = shiftMonth(mes, -1)
  const prevLabel = monthName(prevMes)
  const [trendKey, setTrendKey] = useState('espectadores')

  const list = useMemo(() => pautas.filter((p) => p.mes === mes), [pautas, mes])
  const prevList = useMemo(() => pautas.filter((p) => p.mes === prevMes), [pautas, prevMes])

  const cur = useMemo(() => summarize(list), [list])
  // Sin pautas el mes anterior no hay comparación (no es lo mismo que "cero")
  const prev = useMemo(() => (prevList.length > 0 ? summarize(prevList) : null), [prevList])

  const daily = useMemo(() => buildDaily(list, mes), [list, mes])
  const trend = useMemo(() => buildTrend(pautas, mes), [pautas, mes])
  const highlights = useMemo(() => buildHighlights(list), [list])
  const resumen = useMemo(() => describeMonth(cur, prev, mes), [cur, prev, mes])
  const byTipo = useMemo(
    () => ({ videos: summarize(list.filter((p) => p.tipo === 'Video')), lives: summarize(list.filter((p) => p.tipo === 'LIVE')) }),
    [list]
  )

  if (list.length === 0) {
    return (
      <p className="text-sm text-gray-500 bg-white border border-haus-sky rounded-2xl px-5 py-8 text-center">
        No hay pautas en {monthLabel(mes)} con estos filtros.
      </p>
    )
  }

  const d = (key) => (prev ? change(cur[key], prev[key]) : null)
  const trendMetric = TREND_METRICS.find((m) => m.key === trendKey)
  const hayDosTipos = tipo === 'all' && byTipo.videos.n > 0 && byTipo.lives.n > 0

  return (
    <>
      <section className="rounded-3xl rounded-bl-none bg-haus-blue text-white p-5">
        <p className="text-xs uppercase tracking-wide text-haus-sky">Así nos fue en {monthLabel(mes)}</p>
        <p className="mt-1.5 text-base leading-relaxed">{resumen}</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Inversión"
          value={formatBs(cur.inversionBs)}
          hint={`US$ ${formatNumber(cur.inversionUsd, 2)} · ${formatInt(cur.n)} ${cur.n === 1 ? 'pauta' : 'pautas'}`}
          delta={d('inversionBs')}
          prevLabel={prevLabel}
          mode="neutral"
        />
        <Kpi
          label="Personas alcanzadas"
          value={formatInt(cur.espectadores)}
          hint="Espectadores de lives y visualizaciones de videos"
          delta={d('espectadores')}
          prevLabel={prevLabel}
        />
        <Kpi label="Impresiones" value={formatInt(cur.impresiones)} hint="Veces que se mostró el contenido" delta={d('impresiones')} prevLabel={prevLabel} />
        <Kpi
          label="Interacciones"
          value={formatInt(cur.interacciones)}
          hint={cur.tasaInteraccion != null ? `${formatPct(cur.tasaInteraccion, 1)} de las personas alcanzadas` : 'Me gusta, comentarios y compartidos'}
          delta={d('interacciones')}
          prevLabel={prevLabel}
        />
        <Kpi
          label="Seguidores nuevos"
          value={formatInt(cur.nuevosSeguidores)}
          hint={cur.costoPorSeguidor != null ? `${formatBs(cur.costoPorSeguidor, { decimals: 2 })} por seguidor` : undefined}
          delta={d('nuevosSeguidores')}
          prevLabel={prevLabel}
        />
        <Kpi label="Visitas al perfil" value={formatInt(cur.visitasPerfil)} delta={d('visitasPerfil')} prevLabel={prevLabel} />
        <Kpi
          label="Costo por persona"
          value={cur.costoPorEspectador != null ? formatBs(cur.costoPorEspectador, { decimals: 2 }) : '—'}
          hint="Inversión ÷ personas alcanzadas"
          delta={d('costoPorEspectador')}
          prevLabel={prevLabel}
          mode="down-good"
        />
        <Kpi
          label="Ventas facturadas"
          value={formatBs(cur.facturadoBs)}
          hint={cur.facturadoBs > 0 ? `Ganancia neta ${formatBs(cur.gananciaBs)} · ventas vinculadas a las pautas` : 'Ventas vinculadas a las pautas'}
          delta={d('facturadoBs')}
          prevLabel={prevLabel}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <HighlightCard title="Más personas alcanzadas" pauta={highlights.alcance} value={highlights.alcance ? `${formatInt(highlights.alcance.espectadores)} personas` : ''} />
        <HighlightCard title="Más seguidores nuevos" pauta={highlights.seguidores} value={highlights.seguidores ? `+${formatInt(highlights.seguidores.nuevosSeguidores)} seguidores` : ''} />
        <HighlightCard
          title="La más económica por persona"
          pauta={highlights.economica}
          value={highlights.economica ? `${formatBs(highlights.economica.inversionBs / highlights.economica.espectadores, { decimals: 2 })} por persona` : ''}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col">
          <ChartCard expandable title={`Día a día en ${monthName(mes)}`} question="Las personas alcanzadas cada día (barras) y lo que se invirtió (línea).">
            {(expanded) => <DailyChart rows={daily} expanded={expanded} />}
          </ChartCard>
        </div>

        <div className="flex flex-col">
          <ChartCard expandable title="¿Cómo venimos en los últimos meses?" question="Elige qué mirar. Los meses sin pautas quedan en blanco.">
            {(expanded) => (
              <>
                <div className="inline-flex w-fit flex-wrap rounded-full border border-gray-300 overflow-hidden" role="group" aria-label="Métrica del gráfico">
                  {TREND_METRICS.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setTrendKey(m.key)}
                      aria-pressed={trendKey === m.key}
                      className={`px-3 py-1 text-xs ${trendKey === m.key ? 'bg-haus-blue text-white' : 'bg-white text-gray-600 hover:bg-haus-sky'}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <TrendChart rows={trend} metric={trendMetric} expanded={expanded} />
              </>
            )}
          </ChartCard>
        </div>
      </div>

      {hayDosTipos && <TypeComparison videos={byTipo.videos} lives={byTipo.lives} />}

      <PautasTable pautas={list} />
    </>
  )
}
