import { format, getDaysInMonth } from 'date-fns'
import { es } from 'date-fns/locale'
import { formatBs, formatGrowth, formatInt } from '../format'

/**
 * Matemática del reporte "Resultados de TikTok" (funciones puras, sin React ni Supabase).
 *
 * Una "pauta" es un video o un live que se impulsó con anuncio. Los resultados de cada mes
 * salen de sumar sus pautas; la comparación es contra el mes calendario anterior.
 *  · Inversión = (coste del anuncio + tarifa Apple) × tipo de cambio, en Bs (ya viene en la vista).
 *  · Interacciones = me gusta + comentarios + compartidos.
 */

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))
const safeDiv = (a, b) => (b > 0 ? a / b : null)
const sum = (list, fn) => list.reduce((acc, item) => acc + (fn(item) ?? 0), 0)
/** Suma, o null si ninguna pauta tiene ese dato (así no se muestra un 0 que en realidad es "sin dato"). */
const sumOrNull = (list, fn) => (list.some((item) => fn(item) != null) ? sum(list, fn) : null)

export function normalizePauta(row) {
  const fecha = new Date(row.fecha_hora)
  const meGusta = num(row.me_gusta)
  const comentarios = num(row.comentarios)
  const compartidos = num(row.compartidos)
  const hayInteracciones = [meGusta, comentarios, compartidos].some((v) => v != null)

  return {
    id: row.id,
    fecha,
    mes: format(fecha, 'yyyy-MM'),
    dia: format(fecha, 'yyyy-MM-dd'),
    tipo: row.tipo,
    titulo: row.titulo,
    estado: row.estado,
    sucursal: row.sucursal,
    objetivo: row.objetivo,
    inversionBs: num(row.inversion_bs) ?? 0,
    inversionUsd: num(row.costo_total_usd) ?? 0,
    espectadores: num(row.espectadores) ?? 0,
    impresiones: num(row.impresiones),
    tiempoPromedioSeg: num(row.tiempo_promedio_visualizacion_seg),
    meGusta,
    comentarios,
    compartidos,
    interacciones: hayInteracciones ? (meGusta ?? 0) + (comentarios ?? 0) + (compartidos ?? 0) : null,
    nuevosSeguidores: num(row.nuevos_seguidores),
    visitasPerfil: num(row.visitas_perfil),
    ventasLineas: num(row.ventas_lineas) ?? 0,
    ventasUnidades: num(row.ventas_unidades) ?? 0,
    facturadoBs: num(row.facturado_bs) ?? 0,
    gananciaBs: num(row.ganancia_bs) ?? 0,
  }
}

/** Resumen de un conjunto de pautas (un mes, o un tipo dentro de un mes). */
export function summarize(list) {
  const n = list.length
  const videos = list.filter((p) => p.tipo === 'Video').length
  const inversionBs = sum(list, (p) => p.inversionBs)
  const espectadores = sum(list, (p) => p.espectadores)
  const interacciones = sumOrNull(list, (p) => p.interacciones)
  const nuevosSeguidores = sumOrNull(list, (p) => p.nuevosSeguidores)

  // Tiempo promedio de visualización: promedio ponderado por espectadores
  const conTiempo = list.filter((p) => p.tiempoPromedioSeg != null && p.espectadores > 0)
  const pesoTiempo = sum(conTiempo, (p) => p.espectadores)
  const tiempoPromedioSeg = pesoTiempo > 0 ? sum(conTiempo, (p) => p.tiempoPromedioSeg * p.espectadores) / pesoTiempo : null

  return {
    n,
    videos,
    lives: n - videos,
    inversionBs,
    inversionUsd: sum(list, (p) => p.inversionUsd),
    espectadores,
    impresiones: sumOrNull(list, (p) => p.impresiones),
    interacciones,
    nuevosSeguidores,
    visitasPerfil: sumOrNull(list, (p) => p.visitasPerfil),
    facturadoBs: sum(list, (p) => p.facturadoBs),
    gananciaBs: sum(list, (p) => p.gananciaBs),
    ventasUnidades: sum(list, (p) => p.ventasUnidades),
    costoPorEspectador: safeDiv(inversionBs, espectadores),
    costoPorSeguidor: nuevosSeguidores ? safeDiv(inversionBs, nuevosSeguidores) : null,
    tasaInteraccion: interacciones != null ? safeDiv(interacciones, espectadores) : null,
    tiempoPromedioSeg,
  }
}

/** Cambio de un valor contra el mes anterior. null = no hay con qué comparar. */
export function change(current, previous) {
  if (current == null || previous == null) return { diff: null, pct: null }
  const diff = current - previous
  return { diff, pct: previous > 0 ? diff / previous : null }
}

// ---------- Meses ----------

export function listMonths(pautas) {
  return [...new Set(pautas.map((p) => p.mes))].sort().reverse()
}

/** '2026-10' + (-1) -> '2026-09' */
export function shiftMonth(mes, delta) {
  const [y, m] = mes.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return format(d, 'yyyy-MM')
}

const toDate = (mes) => {
  const [y, m] = mes.split('-').map(Number)
  return new Date(y, m - 1, 1)
}
const capitalize = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const monthLabel = (mes) => capitalize(format(toDate(mes), 'LLLL yyyy', { locale: es }))
export const monthName = (mes) => format(toDate(mes), 'LLLL', { locale: es })
export const monthShort = (mes) => format(toDate(mes), 'LLL yy', { locale: es }).replace('.', '')

// ---------- Series para los gráficos ----------

/** Un punto por día del mes: personas alcanzadas e inversión (0 si ese día no hubo pauta). */
export function buildDaily(list, mes) {
  const date = toDate(mes)
  const rows = Array.from({ length: getDaysInMonth(date) }, (_, i) => ({
    day: i + 1,
    dia: format(new Date(date.getFullYear(), date.getMonth(), i + 1), 'yyyy-MM-dd'),
    espectadores: 0,
    inversionBs: 0,
    pautas: 0,
  }))
  for (const p of list) {
    const row = rows[p.fecha.getDate() - 1]
    if (!row || p.mes !== mes) continue
    row.espectadores += p.espectadores
    row.inversionBs += p.inversionBs
    row.pautas += 1
  }
  return rows
}

/** Resumen de cada uno de los últimos `count` meses hasta `mes` (null si ese mes no tuvo pautas). */
export function buildTrend(list, mes, count = 6) {
  return Array.from({ length: count }, (_, i) => {
    const m = shiftMonth(mes, i - (count - 1))
    const s = summarize(list.filter((p) => p.mes === m))
    return { mes: m, label: monthShort(m), has: s.n > 0, ...s }
  })
}

/** Lo mejor del mes en tres miradas. */
export function buildHighlights(list) {
  const best = (items, score) => items.reduce((top, p) => (top == null || score(p) > score(top) ? p : top), null)

  const alcance = best(list.filter((p) => p.espectadores > 0), (p) => p.espectadores)
  const seguidores = best(list.filter((p) => (p.nuevosSeguidores ?? 0) > 0), (p) => p.nuevosSeguidores)
  const economica = best(
    list.filter((p) => p.espectadores > 0 && p.inversionBs > 0),
    (p) => -(p.inversionBs / p.espectadores)
  )
  return { alcance, seguidores, economica }
}

// ---------- Texto ----------

const plural = (n, one, many) => `${formatInt(n)} ${n === 1 ? one : many}`

/** Resumen en palabras simples de cómo le fue al mes. */
export function describeMonth(cur, prev, mes) {
  if (cur.n === 0) return ''
  const mesNombre = monthName(mes)
  const partes = []
  const tipos = [cur.videos > 0 && plural(cur.videos, 'video', 'videos'), cur.lives > 0 && plural(cur.lives, 'live', 'lives')].filter(Boolean)

  partes.push(
    `En ${mesNombre} hicimos ${plural(cur.n, 'pauta', 'pautas')} (${tipos.join(' y ')}) con una inversión de ${formatBs(cur.inversionBs)}.`
  )

  if (cur.espectadores > 0) {
    const vs = prev ? change(cur.espectadores, prev.espectadores).pct : null
    const comparacion = vs != null ? `, ${formatGrowth(vs)} frente a ${monthName(shiftMonth(mes, -1))}` : ''
    partes.push(`Llegamos a ${formatInt(cur.espectadores)} personas${comparacion}.`)
  }
  if (cur.nuevosSeguidores) partes.push(`Ganamos ${formatInt(cur.nuevosSeguidores)} seguidores nuevos.`)
  if (cur.costoPorEspectador != null) partes.push(`Cada persona alcanzada costó ${formatBs(cur.costoPorEspectador, { decimals: 2 })}.`)
  if (cur.facturadoBs > 0) partes.push(`Las ventas vinculadas facturaron ${formatBs(cur.facturadoBs)}.`)
  return partes.join(' ')
}
