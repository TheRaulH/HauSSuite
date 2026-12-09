import { useMemo } from 'react'
import { Info } from 'lucide-react'
import ChartCard from '../components/ChartCard'
import KpiCard from '../components/KpiCard'
import { formatBs, formatInt, formatPct } from '../format'
import { buildInsights, dayLabelLong, groupByDay, groupBySucursal, summarize } from './calculations'
import { CostoPorSucursalChart, GastoVsCostoChart, LeadsPorDiaChart, LeadsPorSucursalChart } from './charts'

const th = 'py-2 pr-3 font-medium text-right first:text-left'
const td = 'py-2 pr-3 text-right whitespace-nowrap tabular-nums first:text-left'

/** Parte visual del reporte (recibe las filas ya filtradas). */
export default function LeadsMetaView({ rows }) {
  const resumen = useMemo(() => summarize(rows), [rows])
  const dias = useMemo(() => groupByDay(rows), [rows])
  const sucursales = useMemo(() => groupBySucursal(rows), [rows])
  const insights = useMemo(() => buildInsights({ dias, sucursales, formatBs, formatInt, formatPct }), [dias, sucursales])

  if (rows.length === 0) {
    return (
      <p className="text-sm text-gray-500 bg-white border border-haus-sky rounded-2xl px-5 py-8 text-center">
        No hay datos de Meta Ads con estos filtros.
      </p>
    )
  }

  const hayLeads = resumen.leads > 0
  const conCosto = sucursales.filter((s) => s.cpl != null).sort((a, b) => a.cpl - b.cpl)
  const mejorDia = [...dias].sort((a, b) => b.leads - a.leads)[0]
  const sucursalTop = sucursales[0]

  return (
    <>
      {/* Números clave */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Leads conseguidos"
          value={formatInt(resumen.leads)}
          hint={`${resumen.dias} ${resumen.dias === 1 ? 'día' : 'días'} · ${resumen.conjuntos} ${resumen.conjuntos === 1 ? 'conjunto de anuncios' : 'conjuntos de anuncios'}`}
          tone="good"
        />
        <KpiCard label="Invertido en Meta Ads" value={formatBs(resumen.gasto, { decimals: 2 })} hint={`${formatBs(resumen.gastoPorDia, { decimals: 2 })} por día`} />
        <KpiCard
          label="Costo por lead"
          value={resumen.cpl == null ? '—' : formatBs(resumen.cpl, { decimals: 2 })}
          hint={hayLeads ? 'Lo que costó, en promedio, cada lead' : 'Sin leads en este periodo'}
        />
        <KpiCard
          label="Leads por día"
          value={resumen.leadsPorDia == null ? '—' : resumen.leadsPorDia.toLocaleString('es-BO', { maximumFractionDigits: 1 })}
          hint="Promedio de los días del periodo"
        />
        <KpiCard label="Veces que se mostraron los anuncios" value={formatInt(resumen.impresiones)} hint="Impresiones" />
        <KpiCard
          label="Costo por 1.000 impresiones"
          value={resumen.cpm == null ? '—' : formatBs(resumen.cpm, { decimals: 2 })}
          hint="CPM: qué tan caro sale mostrar el anuncio"
        />
        <KpiCard
          label="Mejor día"
          value={mejorDia && mejorDia.leads > 0 ? `${formatInt(mejorDia.leads)} leads` : '—'}
          hint={mejorDia && mejorDia.leads > 0 ? dayLabelLong(mejorDia.fecha) : 'Sin leads en este periodo'}
        />
        <KpiCard
          label="Sucursal con más leads"
          value={sucursalTop && sucursalTop.leads > 0 ? sucursalTop.nombre : '—'}
          hint={sucursalTop && sucursalTop.leads > 0 ? `${formatInt(sucursalTop.leads)} leads · ${formatPct(sucursalTop.shareLeads)} del total` : 'Sin leads en este periodo'}
        />
      </div>

      {/* Lo más importante en palabras */}
      {insights.length > 0 && (
        <section className="bg-haus-cream border border-haus-sand rounded-3xl rounded-bl-none p-5">
          <h3 className="font-semibold text-haus-blue mb-2">Lo más importante, en pocas palabras</h3>
          <ul className="flex flex-col gap-1.5 text-sm text-gray-700 list-disc pl-5">
            {insights.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Gráficos */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="¿Cuántos leads entraron cada día?"
          question="Cada barra es un día. La línea punteada es el promedio."
          takeaway={
            hayLeads
              ? `En promedio entraron ${resumen.leadsPorDia.toLocaleString('es-BO', { maximumFractionDigits: 1 })} leads por día.`
              : 'Todavía no hay leads registrados en este periodo.'
          }
          expandable
        >
          {(expanded) => <LeadsPorDiaChart rows={dias} promedio={resumen.leadsPorDia} expanded={expanded} />}
        </ChartCard>

        <ChartCard
          title="¿Cuánto gastamos y cuánto costó cada lead?"
          question="Barras = lo invertido ese día. Línea naranja = lo que costó cada lead (no hay punto los días sin leads)."
          takeaway={
            resumen.cpl == null
              ? 'Sin leads no se puede calcular el costo por lead.'
              : `El costo promedio fue de ${formatBs(resumen.cpl, { decimals: 2 })} por lead.`
          }
          expandable
        >
          {(expanded) => <GastoVsCostoChart rows={dias} expanded={expanded} />}
        </ChartCard>

        {sucursales.length > 1 && (
          <ChartCard
            title="¿Qué sucursal trajo más leads?"
            question="Total de leads del periodo por sucursal."
            takeaway={
              sucursalTop && sucursalTop.leads > 0
                ? `${sucursalTop.nombre} lidera con ${formatInt(sucursalTop.leads)} leads (${formatPct(sucursalTop.shareLeads)} del total).`
                : 'Ninguna sucursal registró leads en este periodo.'
            }
          >
            <LeadsPorSucursalChart rows={sucursales} />
          </ChartCard>
        )}

        {conCosto.length > 1 && (
          <ChartCard
            title="¿Dónde sale más barato cada lead?"
            question="Costo por lead de cada sucursal. Verde = más barato que el promedio, naranja = más caro. La línea punteada es el promedio."
            takeaway={`El lead más barato salió en ${conCosto[0].nombre} (${formatBs(conCosto[0].cpl, { decimals: 2 })}).`}
          >
            <CostoPorSucursalChart rows={conCosto} promedio={resumen.cpl} />
          </ChartCard>
        )}
      </div>

      {/* Detalle por sucursal */}
      <section className="bg-white border border-haus-sky rounded-3xl rounded-bl-none p-5 flex flex-col gap-3">
        <h3 className="font-semibold text-haus-blue">Detalle por sucursal</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-xs text-gray-400 border-b border-gray-200">
                <th className={th}>Sucursal</th>
                <th className={th}>Leads</th>
                <th className={th}>% de leads</th>
                <th className={th}>Invertido</th>
                <th className={th}>% de inversión</th>
                <th className={th}>Costo por lead</th>
                <th className={th}>Impresiones</th>
                <th className={th}>CPM</th>
              </tr>
            </thead>
            <tbody>
              {sucursales.map((s) => (
                <tr key={s.id} className="border-b border-gray-100">
                  <td className={`${td} text-gray-800`}>{s.nombre}</td>
                  <td className={`${td} font-medium text-haus-blue`}>{formatInt(s.leads)}</td>
                  <td className={td}>{formatPct(s.shareLeads)}</td>
                  <td className={td}>{formatBs(s.gasto, { decimals: 2 })}</td>
                  <td className={td}>{formatPct(s.shareGasto)}</td>
                  <td className={td}>{s.cpl == null ? '—' : formatBs(s.cpl, { decimals: 2 })}</td>
                  <td className={td}>{formatInt(s.impresiones)}</td>
                  <td className={td}>{s.cpm == null ? '—' : formatBs(s.cpm, { decimals: 2 })}</td>
                </tr>
              ))}
            </tbody>
            {sucursales.length > 1 && (
              <tfoot>
                <tr className="font-semibold text-haus-blue">
                  <td className={td}>Total</td>
                  <td className={td}>{formatInt(resumen.leads)}</td>
                  <td className={td}>100%</td>
                  <td className={td}>{formatBs(resumen.gasto, { decimals: 2 })}</td>
                  <td className={td}>100%</td>
                  <td className={td}>{resumen.cpl == null ? '—' : formatBs(resumen.cpl, { decimals: 2 })}</td>
                  <td className={td}>{formatInt(resumen.impresiones)}</td>
                  <td className={td}>{resumen.cpm == null ? '—' : formatBs(resumen.cpm, { decimals: 2 })}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Detalle por día */}
      <details className="bg-white border border-haus-sky rounded-2xl px-5 py-4 text-sm">
        <summary className="cursor-pointer font-medium text-haus-blue">Ver detalle día por día</summary>
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-xs text-gray-400 border-b border-gray-200">
                <th className={th}>Día</th>
                <th className={th}>Leads</th>
                <th className={th}>Invertido</th>
                <th className={th}>Costo por lead</th>
                <th className={th}>Impresiones</th>
              </tr>
            </thead>
            <tbody>
              {[...dias].reverse().map((d) => (
                <tr key={d.fecha} className="border-b border-gray-100">
                  <td className={`${td} text-gray-800 capitalize`}>{dayLabelLong(d.fecha)}</td>
                  <td className={`${td} font-medium text-haus-blue`}>{formatInt(d.leads)}</td>
                  <td className={td}>{formatBs(d.gasto, { decimals: 2 })}</td>
                  <td className={td}>{d.cpl == null ? '—' : formatBs(d.cpl, { decimals: 2 })}</td>
                  <td className={td}>{formatInt(d.impresiones)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className="text-sm text-gray-600 bg-white border border-haus-sky rounded-2xl px-5 py-4">
        <summary className="cursor-pointer font-medium text-haus-blue inline-flex items-center gap-2">
          <Info size={16} aria-hidden />
          ¿Cómo se calcula?
        </summary>
        <ul className="list-disc pl-5 mt-3 flex flex-col gap-1.5">
          <li>
            <strong>Leads:</strong> la columna «Resultados» de Meta Ads, sumada por día y por sucursal.
          </li>
          <li>
            <strong>Invertido:</strong> el monto gastado en bolivianos de cada conjunto de anuncios.
          </li>
          <li>
            <strong>Costo por lead:</strong> inversión dividida entre leads, con las sumas del periodo (no es un promedio
            de costos). Si un día o una sucursal no tuvo leads, no se calcula.
          </li>
          <li>
            <strong>CPM:</strong> lo que cuesta mostrar el anuncio 1.000 veces (inversión ÷ impresiones × 1.000).
          </li>
          <li>
            El alcance no se suma entre días porque una misma persona se contaría varias veces.
          </li>
        </ul>
      </details>
    </>
  )
}
