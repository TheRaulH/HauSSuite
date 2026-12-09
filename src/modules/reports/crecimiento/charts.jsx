import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompact, formatGrowth, formatInt, formatSigned } from '../format'
import { NETWORKS } from '../benchmarks/networks'

const BLUE = '#123B64'
const UP = '#7C8861'
const DOWN = '#E76100'

const axisProps = { tick: { fontSize: 12, fill: '#6b7280' }, tickLine: false, axisLine: false }
const grid = <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />

/** Alto fijo en la tarjeta; todo el espacio disponible en pantalla completa. */
function ChartBox({ expanded, height = 300, children }) {
  return expanded ? <div className="flex-1 min-h-0">{children}</div> : <div style={{ height }}>{children}</div>
}

const nameOf = (red) => (red === 'total' ? 'Total' : NETWORKS[red].label)

/** ¿Cómo viene cada red mes a mes? Una línea por red (y el total si se pide). */
export function EvolutionChart({ rows, redes, showTotal, expanded }) {
  return (
    <ChartBox expanded={expanded} height={320}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} width={56} domain={['auto', 'auto']} tickFormatter={formatCompact} />
          <Tooltip formatter={(v, name) => [formatInt(v), nameOf(name)]} />
          <Legend formatter={nameOf} />
          {redes.map((red) => (
            <Line
              key={red}
              type="monotone"
              dataKey={red}
              stroke={NETWORKS[red].color}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          ))}
          {showTotal && (
            <Line type="monotone" dataKey="total" stroke={BLUE} strokeWidth={2.5} strokeDasharray="6 4" dot={false} connectNulls />
          )}
        </LineChart>
      </ResponsiveContainer>
    </ChartBox>
  )
}

/** % de crecimiento de cada mes frente al anterior, por red. */
export function GrowthChart({ rows, redes, expanded }) {
  return (
    <ChartBox expanded={expanded} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} width={56} tickFormatter={(v) => formatGrowth(v)} />
          <Tooltip formatter={(v, name) => [formatGrowth(v), nameOf(name)]} />
          <Legend formatter={nameOf} />
          <ReferenceLine y={0} stroke="#9ca3af" />
          {redes.map((red) => (
            <Bar key={red} dataKey={red} fill={NETWORKS[red].color} radius={[4, 4, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartBox>
  )
}

/** Cuánto ganó (verde) o perdió (naranja) cada red contra el mes anterior. */
export function DiffChart({ rows, unit, expanded }) {
  const data = rows.map((r) => ({ ...r, diff: r.diff ?? 0, missing: r.diff == null }))
  return (
    <ChartBox expanded={expanded} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 16, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="label" {...axisProps} tickMargin={8} />
          {/* Margen arriba y abajo para que el rótulo de cada barra no se pise con el eje */}
          <YAxis
            {...axisProps}
            width={56}
            tickFormatter={formatCompact}
            domain={[(min) => Math.min(0, min) * 1.3, (max) => Math.max(0, max) * 1.3]}
          />
          <Tooltip
            formatter={(v, _name, item) => [item.payload.missing ? 'Sin dato del mes anterior' : formatSigned(v), unit]}
          />
          <ReferenceLine y={0} stroke="#9ca3af" />
          <Bar
            dataKey="diff"
            radius={[4, 4, 0, 0]}
            label={{ position: 'top', fontSize: 12, fill: '#374151', formatter: (v) => (v === 0 ? '' : formatSigned(v)) }}
          >
            {data.map((r) => (
              <Cell key={r.red} fill={r.diff >= 0 ? UP : DOWN} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartBox>
  )
}
