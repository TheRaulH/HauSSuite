import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatBs, formatCompact, formatInt } from '../format'

const BLUE = '#123B64'
const ORANGE = '#E76100'

const axisProps = { tick: { fontSize: 12, fill: '#6b7280' }, tickLine: false, axisLine: false }
const grid = <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />

function ChartBox({ expanded, height = 300, children }) {
  return expanded ? <div className="flex-1 min-h-0">{children}</div> : <div style={{ height }}>{children}</div>
}

/** Día a día del mes: personas alcanzadas (barras) e inversión (línea). */
export function DailyChart({ rows, expanded }) {
  return (
    <ChartBox expanded={expanded} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" />
          <YAxis yAxisId="left" {...axisProps} width={52} tickFormatter={formatCompact} />
          <YAxis yAxisId="right" orientation="right" {...axisProps} width={52} tickFormatter={formatCompact} />
          <Tooltip
            labelFormatter={(day) => `Día ${day}`}
            formatter={(v, name) => (name === 'Inversión' ? [formatBs(v), name] : [formatInt(v), name])}
          />
          <Legend />
          <Bar yAxisId="left" dataKey="espectadores" name="Personas alcanzadas" fill={BLUE} radius={[4, 4, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="inversionBs" name="Inversión" stroke={ORANGE} strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartBox>
  )
}

/** Los últimos meses en una sola métrica (la que se elija). */
export function TrendChart({ rows, metric, expanded }) {
  return (
    <ChartBox expanded={expanded} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          {grid}
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} width={56} tickFormatter={formatCompact} />
          <Tooltip formatter={(v) => [metric.money ? formatBs(v) : formatInt(v), metric.label]} />
          <Line
            type="monotone"
            dataKey={(row) => (row.has ? row[metric.key] : null)}
            name={metric.label}
            stroke={BLUE}
            strokeWidth={2.5}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartBox>
  )
}
