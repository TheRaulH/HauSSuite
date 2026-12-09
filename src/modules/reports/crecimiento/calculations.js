import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatGrowth, formatPct, formatSigned } from '../format'
import { NETWORKS } from '../benchmarks/networks'

export const NETWORK_IDS = ['facebook', 'instagram', 'tiktok']

export const METRICS = [
  { id: 'seguidores', label: 'Seguidores' },
  { id: 'visualizaciones', label: 'Visualizaciones' },
  { id: 'interacciones', label: 'Interacciones' },
  { id: 'visitas_perfil', label: 'Visitas al perfil' },
]
export const METRIC_BY_ID = Object.fromEntries(METRICS.map((m) => [m.id, m]))

/** Fila de la tabla -> { periodo: '2026-04-01', red, metrica, valor } */
export function normalizeRow(r) {
  return { periodo: String(r.periodo).slice(0, 10), red: r.red_social, metrica: r.metrica, valor: Number(r.valor) }
}

export function buildIndex(rows) {
  return new Map(rows.map((r) => [`${r.red}|${r.metrica}|${r.periodo}`, r.valor]))
}

const valueAt = (index, red, metrica, periodo) => index.get(`${red}|${metrica}|${periodo}`) ?? null

/** Meses con datos, del más reciente al más antiguo. */
export function listPeriods(rows) {
  return [...new Set(rows.map((r) => r.periodo))].sort().reverse()
}

/** '2026-05-01' + (-1) -> '2026-04-01' (sin pasar por zonas horarias). */
export function shiftPeriod(periodo, delta) {
  const [y, m] = periodo.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

const toDate = (periodo) => {
  const [y, m] = periodo.split('-').map(Number)
  return new Date(y, m - 1, 1)
}
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

/** "Abril 2026" */
export const periodLabel = (periodo) => capitalize(format(toDate(periodo), 'LLLL yyyy', { locale: es }))
/** "abr 26" (ejes de gráficos) */
export const shortPeriod = (periodo) => format(toDate(periodo), 'LLL yy', { locale: es }).replace('.', '')
/** "abril" */
export const monthOnly = (periodo) => format(toDate(periodo), 'LLLL', { locale: es })

/**
 * Compara un mes con el mes calendario anterior.
 * Si falta alguno de los dos datos no se inventa nada: diff y pct quedan en null.
 */
export function compare(index, red, metrica, periodo) {
  const current = valueAt(index, red, metrica, periodo)
  const previous = valueAt(index, red, metrica, shiftPeriod(periodo, -1))
  const diff = current != null && previous != null ? current - previous : null
  const pct = diff != null && previous > 0 ? diff / previous : null
  return { current, previous, diff, pct }
}

/**
 * Total de las redes elegidas.
 *  · current: suma de lo que hay este mes.
 *  · diff / pct: solo con las redes que tienen ambos meses (para no comparar peras con manzanas).
 *  · partial: alguna red no tiene dato en uno de los dos meses; en ese caso pairCurrent / pairPrevious
 *    son los totales comparables (los que usa la tabla para que las cuentas cuadren).
 */
export function compareTotal(index, redes, metrica, periodo) {
  let current = null
  let previous = null
  let pairCurrent = 0
  let pairPrevious = 0
  let pairs = 0
  let missing = false

  for (const red of redes) {
    const c = compare(index, red, metrica, periodo)
    if (c.current != null) current = (current ?? 0) + c.current
    if (c.previous != null) previous = (previous ?? 0) + c.previous
    if (c.diff != null) {
      pairCurrent += c.current
      pairPrevious += c.previous
      pairs += 1
    } else {
      missing = true
    }
  }
  const diff = pairs > 0 ? pairCurrent - pairPrevious : null
  const pct = pairs > 0 && pairPrevious > 0 ? diff / pairPrevious : null
  return { current, previous, diff, pct, partial: missing && pairs > 0, pairCurrent, pairPrevious }
}

/** Evolución mes a mes (para el gráfico de líneas): una columna por red + total. */
export function buildEvolution(index, redes, metrica, periodsAsc) {
  return periodsAsc.map((periodo) => {
    const row = { periodo, label: shortPeriod(periodo) }
    let total = null
    for (const red of redes) {
      const v = valueAt(index, red, metrica, periodo)
      row[red] = v
      if (v != null) total = (total ?? 0) + v
    }
    row.total = total
    return row
  })
}

/** % de crecimiento de cada mes contra el anterior, por red (para el gráfico de barras). */
export function buildGrowthSeries(index, redes, metrica, periodsAsc) {
  return periodsAsc.map((periodo) => {
    const row = { periodo, label: shortPeriod(periodo) }
    for (const red of redes) row[red] = compare(index, red, metrica, periodo).pct
    return row
  })
}

/** Cuánto ganó o perdió cada red contra el mes anterior. */
export function buildDiffRows(index, redes, metrica, periodo) {
  return redes.map((red) => ({ red, label: NETWORKS[red].label, ...compare(index, red, metrica, periodo) }))
}

/** Conclusión en palabras simples sobre qué red creció más y cuál menos. */
export function describeGrowth(diffRows, metricLabel) {
  const withPct = diffRows.filter((r) => r.pct != null)
  if (withPct.length === 0) return 'Aún no hay un mes anterior con el que comparar.'

  const sorted = [...withPct].sort((a, b) => b.pct - a.pct)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  const what = metricLabel.toLowerCase()

  let text = `En ${what}, ${best.label} fue la red que más ${best.pct >= 0 ? 'creció' : 'se movió'}: ${formatGrowth(best.pct)} (${formatSigned(best.diff)}).`
  if (sorted.length > 1) {
    text +=
      worst.pct < 0
        ? ` ${worst.label} bajó ${formatPct(Math.abs(worst.pct), 1)} (${formatSigned(worst.diff)}).`
        : ` ${worst.label} fue la que menos creció: ${formatGrowth(worst.pct)}.`
  }
  return text
}
