import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

const num = (v) => {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Etiqueta corta de un día 'yyyy-MM-dd' → "12 nov". */
export function dayLabel(fecha) {
  return format(parseISO(fecha), 'd MMM', { locale: es })
}

/** Etiqueta larga de un día 'yyyy-MM-dd' → "jueves 12 de noviembre". */
export function dayLabelLong(fecha) {
  return format(parseISO(fecha), "EEEE d 'de' MMMM", { locale: es })
}

/** Una fila de meta_ads_rendimiento_diario → objeto listo para el reporte. "Resultados" de Meta = leads. */
export function normalizeRow(r) {
  return {
    id: r.id,
    fecha: r.fecha_reporte, // 'yyyy-MM-dd' (se compara como texto, sin problemas de zona horaria)
    conjunto: r.nombre_conjunto_anuncios_original,
    sucursal: r.sucursal,
    sucursalNombre: r.sucursal_nombre,
    leads: num(r.resultados) ?? 0,
    gasto: num(r.monto_gastado_bob) ?? 0,
    impresiones: num(r.impresiones) ?? 0,
    alcance: num(r.alcance) ?? 0,
  }
}

const ratio = (a, b) => (b > 0 ? a / b : null)

/** Totales y promedios del conjunto de filas. El costo por lead se calcula con las sumas, no promediando costos. */
export function summarize(rows) {
  const leads = rows.reduce((s, r) => s + r.leads, 0)
  const gasto = rows.reduce((s, r) => s + r.gasto, 0)
  const impresiones = rows.reduce((s, r) => s + r.impresiones, 0)
  const dias = new Set(rows.map((r) => r.fecha)).size
  const conjuntos = new Set(rows.map((r) => r.conjunto)).size
  return {
    leads,
    gasto,
    impresiones,
    dias,
    conjuntos,
    cpl: ratio(gasto, leads),
    cpm: impresiones > 0 ? (gasto / impresiones) * 1000 : null,
    leadsPorDia: ratio(leads, dias),
    gastoPorDia: ratio(gasto, dias),
  }
}

/** Una fila por día (ordenadas), con leads, gasto y costo por lead del día. */
export function groupByDay(rows) {
  const map = new Map()
  for (const r of rows) {
    const d = map.get(r.fecha) ?? { fecha: r.fecha, label: dayLabel(r.fecha), leads: 0, gasto: 0, impresiones: 0 }
    d.leads += r.leads
    d.gasto += r.gasto
    d.impresiones += r.impresiones
    map.set(r.fecha, d)
  }
  return [...map.values()]
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
    .map((d) => ({ ...d, cpl: ratio(d.gasto, d.leads) }))
}

/** Una fila por sucursal, de la que más leads trajo a la que menos. */
export function groupBySucursal(rows) {
  const map = new Map()
  for (const r of rows) {
    const s = map.get(r.sucursal) ?? { id: r.sucursal, nombre: r.sucursalNombre, leads: 0, gasto: 0, impresiones: 0 }
    s.leads += r.leads
    s.gasto += r.gasto
    s.impresiones += r.impresiones
    map.set(r.sucursal, s)
  }
  const list = [...map.values()]
  const totalLeads = list.reduce((s, x) => s + x.leads, 0)
  const totalGasto = list.reduce((s, x) => s + x.gasto, 0)
  return list
    .map((s) => ({
      ...s,
      cpl: ratio(s.gasto, s.leads),
      cpm: s.impresiones > 0 ? (s.gasto / s.impresiones) * 1000 : null,
      shareLeads: ratio(s.leads, totalLeads),
      shareGasto: ratio(s.gasto, totalGasto),
    }))
    .sort((a, b) => b.leads - a.leads || b.gasto - a.gasto)
}

/** Sucursales presentes en los datos, para el filtro. */
export function listSucursales(rows) {
  const map = new Map()
  for (const r of rows) map.set(r.sucursal, r.sucursalNombre)
  return [...map.entries()].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/** Frases simples con lo más importante del periodo. */
export function buildInsights({ dias, sucursales, formatBs, formatInt, formatPct }) {
  const out = []

  const mejorDia = [...dias].sort((a, b) => b.leads - a.leads)[0]
  if (mejorDia && mejorDia.leads > 0 && dias.length > 1) {
    out.push(`El mejor día fue el ${dayLabelLong(mejorDia.fecha)}, con ${formatInt(mejorDia.leads)} leads.`)
  }

  const top = sucursales[0]
  if (top && top.leads > 0 && sucursales.length > 1) {
    out.push(
      `${top.nombre} trajo ${formatPct(top.shareLeads)} de los leads y se llevó ${formatPct(top.shareGasto)} de la inversión.`
    )
  }

  // Comparación de costo por lead solo entre sucursales que sí tuvieron leads
  const conLeads = sucursales.filter((s) => s.cpl != null)
  if (conLeads.length > 1) {
    const barata = [...conLeads].sort((a, b) => a.cpl - b.cpl)[0]
    const cara = [...conLeads].sort((a, b) => b.cpl - a.cpl)[0]
    out.push(
      `El lead más barato salió en ${barata.nombre} (${formatBs(barata.cpl, { decimals: 2 })}) y el más caro en ${cara.nombre} (${formatBs(cara.cpl, { decimals: 2 })}).`
    )
  }

  const sinLeads = sucursales.filter((s) => s.leads === 0 && s.gasto > 0)
  if (sinLeads.length > 0) {
    const total = sinLeads.reduce((s, x) => s + x.gasto, 0)
    out.push(
      `${sinLeads.map((s) => s.nombre).join(', ')} ${sinLeads.length === 1 ? 'gastó' : 'gastaron'} ${formatBs(total, { decimals: 2 })} sin registrar leads.`
    )
  }

  return out
}
