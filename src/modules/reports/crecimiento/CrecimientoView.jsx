import { useMemo, useState } from 'react'
import ChartCard from '../components/ChartCard'
import { NetworkBadge, NETWORKS } from '../benchmarks/networks'
import { formatGrowth, formatInt, formatSigned } from '../format'
import {
  METRIC_BY_ID,
  METRICS,
  buildDiffRows,
  buildEvolution,
  buildGrowthSeries,
  buildIndex,
  compare,
  compareTotal,
  describeGrowth,
  monthOnly,
  periodLabel,
  shiftPeriod,
} from './calculations'
import { DiffChart, EvolutionChart, GrowthChart } from './charts'

const UP = '#4b5636'
const DOWN = '#a14400'

/** "▲ +3,4% · +1.234" en verde/naranja, o "Sin mes anterior" si no hay con qué comparar. */
function Delta({ pct, diff, className = '' }) {
  if (pct == null && diff == null) return <span className={`text-gray-400 ${className}`}>Sin mes anterior</span>
  const up = (diff ?? pct) >= 0
  return (
    <span className={`font-medium ${className}`} style={{ color: up ? UP : DOWN }}>
      {up ? '▲' : '▼'} {formatGrowth(pct)}
      {diff != null && <span className="font-normal"> · {formatSigned(diff)}</span>}
    </span>
  )
}

function KpiGrowth({ id, label, current, pct, diff, prevMonth }) {
  return (
    <div className="rounded-2xl border border-haus-sky bg-white p-4 flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <NetworkBadge id={id} size={26} />
        <p className="text-sm text-gray-500">{label}</p>
      </div>
      <p className="text-2xl font-bold leading-tight text-haus-blue">{formatInt(current)}</p>
      <p className="text-xs">
        <Delta pct={pct} diff={diff} />
        {(pct != null || diff != null) && <span className="text-gray-500"> vs {prevMonth}</span>}
      </p>
    </div>
  )
}

const th = 'px-3 py-2 text-xs font-medium text-gray-500 text-right first:text-left'
const td = 'px-3 py-2 text-sm text-right tabular-nums first:text-left'

/** El reporte completo en una tabla: todas las métricas, red por red, contra el mes anterior. */
function ComparisonTable({ index, redes, periodo }) {
  const prevPeriod = shiftPeriod(periodo, -1)
  return (
    <section className="bg-white border border-haus-sky rounded-3xl rounded-bl-none p-5 flex flex-col gap-3">
      <div>
        <h3 className="font-semibold text-haus-blue">Comparación con el mes anterior</h3>
        <p className="text-sm text-gray-500">
          {periodLabel(periodo)} contra {periodLabel(prevPeriod)}, en todas las métricas.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr className="border-b border-haus-sky">
              <th className={th}>Red</th>
              <th className={th}>{monthOnly(prevPeriod)}</th>
              <th className={th}>{monthOnly(periodo)}</th>
              <th className={th}>Diferencia</th>
              <th className={th}>Crecimiento</th>
            </tr>
          </thead>
          {METRICS.map((metric) => {
            const rows = redes.map((red) => ({ key: red, label: NETWORKS[red].label, ...compare(index, red, metric.id, periodo) }))
            const t = redes.length > 1 ? compareTotal(index, redes, metric.id, periodo) : null
            // Con datos incompletos, el total de la tabla suma solo las redes que tienen ambos meses
            const total = t
              ? {
                  key: 'total',
                  label: t.partial ? 'Total*' : 'Total',
                  previous: t.partial ? t.pairPrevious : t.previous,
                  current: t.partial ? t.pairCurrent : t.current,
                  diff: t.diff,
                  pct: t.pct,
                }
              : null
            return (
              <tbody key={metric.id}>
                <tr>
                  <th colSpan={5} className="bg-haus-cream px-3 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-haus-blue">
                    {metric.label}
                  </th>
                </tr>
                {[...rows, ...(total ? [total] : [])].map((r) => (
                  <tr key={r.key} className={`border-b border-gray-100 ${r.key === 'total' ? 'font-semibold' : ''}`}>
                    <td className={td}>{r.label}</td>
                    <td className={`${td} text-gray-600`}>{formatInt(r.previous)}</td>
                    <td className={td}>{formatInt(r.current)}</td>
                    <td className={td}>
                      {r.diff == null ? <span className="text-gray-400">—</span> : <span style={{ color: r.diff >= 0 ? UP : DOWN }}>{formatSigned(r.diff)}</span>}
                    </td>
                    <td className={td}>
                      {r.pct == null ? <span className="text-gray-400">—</span> : <span style={{ color: r.pct >= 0 ? UP : DOWN }}>{r.pct >= 0 ? '▲' : '▼'} {formatGrowth(r.pct)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            )
          })}
        </table>
      </div>
      <p className="text-xs text-gray-500">
        — No hay dato de ese mes. * El total solo suma las redes que tienen los dos meses.
      </p>
    </section>
  )
}

/** KPIs, gráficos y tabla del mes elegido. */
export default function CrecimientoView({ rows, periods, selected, metrica, redes }) {
  const index = useMemo(() => buildIndex(rows), [rows])
  const metric = METRIC_BY_ID[metrica]
  const prevMonth = monthOnly(shiftPeriod(selected, -1))

  const periodsAsc = useMemo(() => [...periods].reverse(), [periods])
  const diffRows = useMemo(() => buildDiffRows(index, redes, metrica, selected), [index, redes, metrica, selected])
  const total = useMemo(() => compareTotal(index, redes, metrica, selected), [index, redes, metrica, selected])
  const evolution = useMemo(() => buildEvolution(index, redes, metrica, periodsAsc), [index, redes, metrica, periodsAsc])
  const growth = useMemo(() => buildGrowthSeries(index, redes, metrica, periodsAsc), [index, redes, metrica, periodsAsc])

  // La línea del total domina la escala y aplasta a las redes: se enciende solo si se pide
  const [showTotal, setShowTotal] = useState(false)

  const hasPrevious = diffRows.some((r) => r.previous != null)

  return (
    <>
      <div className={`grid gap-4 sm:grid-cols-2 ${redes.length > 1 ? 'lg:grid-cols-4' : 'lg:grid-cols-2'}`}>
        {diffRows.map((r) => (
          <KpiGrowth key={r.red} id={r.red} label={`${r.label} · ${metric.label.toLowerCase()}`} current={r.current} pct={r.pct} diff={r.diff} prevMonth={prevMonth} />
        ))}
        {redes.length > 1 && (
          <div className="rounded-2xl border border-haus-blue bg-haus-blue p-4 flex flex-col gap-1.5 text-white">
            <p className="text-sm text-haus-sky">Total · {metric.label.toLowerCase()}</p>
            <p className="text-2xl font-bold leading-tight">{formatInt(total.current)}</p>
            <p className="text-xs text-haus-sky">
              {total.pct == null ? 'Sin mes anterior' : `${total.pct >= 0 ? '▲' : '▼'} ${formatGrowth(total.pct)} · ${formatSigned(total.diff)} vs ${prevMonth}`}
            </p>
          </div>
        )}
      </div>

      {!hasPrevious && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
          No hay datos de {periodLabel(shiftPeriod(selected, -1))} para esta métrica, así que aún no se puede comparar. Elige otro mes.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col lg:col-span-2">
          <ChartCard
            expandable
            title={`${metric.label}: ¿cómo viene cada red mes a mes?`}
            question="Una línea por red. Pasa el cursor para ver el número de cada mes."
            takeaway={describeGrowth(diffRows, metric.label)}
          >
            {(expanded) => (
              <>
                {redes.length > 1 && (
                  <label className="flex w-fit items-center gap-2 text-sm text-gray-600">
                    <input type="checkbox" checked={showTotal} onChange={(e) => setShowTotal(e.target.checked)} />
                    Incluir la línea del total
                  </label>
                )}
                <EvolutionChart rows={evolution} redes={redes} showTotal={showTotal && redes.length > 1} expanded={expanded} />
              </>
            )}
          </ChartCard>
        </div>

        <div className="flex flex-col">
          <ChartCard
            expandable
            title="¿Cuánto crecimos cada mes?"
            question="Porcentaje de crecimiento frente al mes anterior."
          >
            {(expanded) => <GrowthChart rows={growth} redes={redes} expanded={expanded} />}
          </ChartCard>
        </div>

        <div className="flex flex-col">
          <ChartCard
            expandable
            title={`Ganancia o pérdida en ${monthOnly(selected)}`}
            question={`Cuánto sumó o restó cada red contra ${prevMonth}.`}
          >
            {(expanded) => <DiffChart rows={diffRows} unit={metric.label} expanded={expanded} />}
          </ChartCard>
        </div>
      </div>

      <ComparisonTable index={index} redes={redes} periodo={selected} />
    </>
  )
}
