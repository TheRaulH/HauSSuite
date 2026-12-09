import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatBs, formatInt } from '../format'

const BLUE = '#123B64'
const OLIVE = '#7C8861'
const ORANGE = '#E76100'

const axisProps = { tick: { fontSize: 12, fill: '#6b7280' }, tickLine: false, axisLine: false }
const xDay = { dataKey: 'label', ...axisProps, interval: 'preserveStartEnd', minTickGap: 16 }
/** En pantalla completa el gráfico ocupa todo el alto disponible; en la tarjeta tiene alto fijo. */
function ChartBox({ expanded, height = 280, children }) {
  return expanded ? <div className="flex-1 min-h-0">{children}</div> : <div style={{ height }}>{children}</div>
}

const trim = (text, max = 22) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

/** ¿Cuántos leads entraron cada día? */
export function LeadsPorDiaChart({ rows, promedio, expanded }) {
  return (
    <ChartBox expanded={expanded}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
        <XAxis {...xDay} />
        <YAxis {...axisProps} width={40} allowDecimals={false} />
        <Tooltip formatter={(v) => [formatInt(v), 'Leads']} />
        {promedio > 0 && (
          <ReferenceLine
            y={promedio}
            stroke={OLIVE}
            strokeDasharray="4 4"
            label={{ value: 'Promedio', fill: OLIVE, fontSize: 12, position: 'insideTopRight' }}
          />
        )}
        <Bar dataKey="leads" name="Leads" fill={BLUE} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
    </ChartBox>
  )
}

/** ¿Cuánto gastamos y cuánto nos costó cada lead, día por día? Barras = gasto, línea = costo por lead. */
export function GastoVsCostoChart({ rows, expanded }) {
  return (
    <ChartBox expanded={expanded}>
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
        <XAxis {...xDay} />
        <YAxis yAxisId="gasto" {...axisProps} width={44} />
        <YAxis yAxisId="cpl" orientation="right" {...axisProps} width={44} />
        <Tooltip formatter={(v, name) => [formatBs(v, { decimals: 2 }), name]} />
        <Legend />
        <Bar yAxisId="gasto" dataKey="gasto" name="Invertido en el día" fill="#DCE3EB" stroke={BLUE} radius={[4, 4, 0, 0]} />
        <Line yAxisId="cpl" type="monotone" dataKey="cpl" name="Costo por lead" stroke={ORANGE} strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
      </ComposedChart>
    </ResponsiveContainer>
    </ChartBox>
  )
}

/** ¿Qué sucursal trajo más leads? */
export function LeadsPorSucursalChart({ rows }) {
  const height = Math.max(160, rows.length * 48 + 40)
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
        <XAxis type="number" {...axisProps} allowDecimals={false} />
        <YAxis type="category" dataKey="nombre" width={120} {...axisProps} tickFormatter={(t) => trim(t)} />
        <Tooltip formatter={(v) => [formatInt(v), 'Leads']} />
        <Bar dataKey="leads" name="Leads" fill={BLUE} radius={4} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** ¿Dónde sale más barato cada lead? Verde = por debajo del costo promedio, naranja = por encima. */
export function CostoPorSucursalChart({ rows, promedio }) {
  const height = Math.max(160, rows.length * 48 + 40)
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
        <XAxis type="number" {...axisProps} />
        <YAxis type="category" dataKey="nombre" width={120} {...axisProps} tickFormatter={(t) => trim(t)} />
        <Tooltip formatter={(v) => [formatBs(v, { decimals: 2 }), 'Costo por lead']} />
        {promedio > 0 && <ReferenceLine x={promedio} stroke="#9ca3af" strokeDasharray="4 4" />}
        <Bar dataKey="cpl" name="Costo por lead" radius={4}>
          {rows.map((r) => (
            <Cell key={r.id} fill={promedio != null && r.cpl > promedio ? ORANGE : OLIVE} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
