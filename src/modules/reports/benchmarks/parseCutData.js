import { PLATFORMS } from './calculations'

/**
 * Lee los datos de un cierre pegados como texto y devuelve { date, entries, warnings }.
 * Acepta tres formatos:
 *  1) El SQL de la plantilla ya llenado:  ('2026-12-01', 'CAMSA', 'facebook', 936000)
 *  2) Una tabla pegada desde Excel: encabezado con Facebook / Instagram / TikTok y una fila por retail
 *  3) Una línea por dato:  CAMSA facebook 936000
 */

const PLATFORM_WORDS = [
  ['facebook', /\b(facebook|face|fb)\b/i],
  ['instagram', /\b(instagram|insta|ig)\b/i],
  ['tiktok', /\b(tik\s?tok|tt)\b/i],
]
const PLATFORM_IDS = new Set(PLATFORMS.map((p) => p.id))

export function normalizeRetail(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
}

/** "936.000" → 936000 · "1,2 M" → 1200000 · "12,5k" → 12500 · "NULL" o vacío → null */
export function parseFollowers(raw) {
  const text = String(raw ?? '').trim().toLowerCase()
  if (!text || text === 'null' || text === '-' || text === '—') return null
  const m = text.match(/^(\d[\d.,\s]*)\s*(k|mil|m|mm)?$/)
  if (!m) return null
  const [, num, suffix] = m
  if (suffix) {
    const base = parseFloat(num.replace(/\s/g, '').replace(',', '.'))
    if (!Number.isFinite(base)) return null
    return Math.round(base * (suffix === 'k' || suffix === 'mil' ? 1_000 : 1_000_000))
  }
  const digits = num.replace(/[.,\s]/g, '')
  const n = Number(digits)
  return Number.isSafeInteger(n) ? n : null
}

function platformOf(cell) {
  const text = String(cell ?? '')
  const hit = PLATFORM_WORDS.find(([, re]) => re.test(text))
  return hit ? hit[0] : null
}

/** Redes nombradas en una línea, en el orden en que aparecen. */
function platformsIn(line) {
  const re = /\b(facebook|face|fb|instagram|insta|ig|tik\s?tok|tt)\b/gi
  return [...String(line).matchAll(re)].map((m) => platformOf(m[1]))
}

function splitCells(line) {
  let cells = line.split(/\t|;|\|/)
  if (cells.length === 1) cells = line.split(/\s{2,}/)
  if (cells.length === 1 && /^[^,\d]+(,\s*[\d.]+)+$/.test(line)) cells = line.split(',')
  if (cells.length === 1) {
    // "CAMSA 936000 450000 12000": el nombre llega hasta el primer número
    const tokens = line.split(/\s+/)
    const at = tokens.findIndex((t) => /^\d/.test(t))
    if (at > 0) cells = [tokens.slice(0, at).join(' '), ...tokens.slice(at)]
  }
  return cells.map((c) => c.trim()).filter((c, i) => i === 0 || c !== '')
}

function detectDate(text) {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return iso[0]
  const dmy = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  return null
}

function parseSql(text) {
  const re = /\(\s*'(\d{4}-\d{2}-\d{2})'\s*,\s*'((?:[^']|'')*)'\s*,\s*'(facebook|instagram|tiktok)'\s*,\s*(NULL|[\d.,]+)\s*\)/gi
  const found = [...text.matchAll(re)]
  if (found.length === 0) return null
  const warnings = []
  const dates = found.map((f) => f[1])
  const date = dates[0]
  if (new Set(dates).size > 1) warnings.push('El texto trae más de una fecha; se usará la primera.')
  let empty = 0
  const entries = []
  for (const [, d, retail, platform, value] of found) {
    if (d !== date) continue
    const followers = parseFollowers(value)
    if (followers == null) {
      empty += 1
      continue
    }
    entries.push({ retail: normalizeRetail(retail.replace(/''/g, "'")), platform: platform.toLowerCase(), followers })
  }
  if (empty > 0) warnings.push(`${empty} dato(s) siguen en NULL: se dejan vacíos para que los completes.`)
  return { date, entries, warnings }
}

export function parseCutData(text) {
  const source = String(text ?? '').trim()
  if (!source) return { date: null, entries: [], warnings: [] }

  const sql = parseSql(source)
  if (sql) return sql

  const warnings = []
  const date = detectDate(source)
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^--/.test(l))
  const entries = []
  const push = (retail, platform, raw, line) => {
    const name = normalizeRetail(retail)
    const followers = parseFollowers(raw)
    if (!name || !PLATFORM_IDS.has(platform) || followers == null) {
      warnings.push(`No pude leer: «${line}»`)
      return
    }
    entries.push({ retail: name, platform, followers })
  }

  // Formato tabla: una línea de encabezado con al menos dos redes
  const headerAt = lines.findIndex((l) => new Set(platformsIn(l)).size >= 2)
  if (headerAt >= 0) {
    const columns = platformsIn(lines[headerAt])
    for (const line of lines.slice(headerAt + 1)) {
      const cells = splitCells(line)
      const [name, ...values] = cells
      if (!name || values.length === 0) {
        warnings.push(`No pude leer: «${line}»`)
        continue
      }
      if (values.length < columns.length) warnings.push(`«${name}» trae menos columnas que el encabezado.`)
      columns.forEach((platform, i) => {
        if (values[i] !== undefined) push(name, platform, values[i], line)
      })
    }
  } else {
    // Una línea por dato: «RETAIL red número»
    const long = /^(.*?)[\s:;,\t|=-]*\b(facebook|face|fb|instagram|insta|ig|tik\s?tok|tt)\b[\s:;,\t|=-]*(.+)$/i
    for (const line of lines) {
      const m = line.match(long)
      if (!m) {
        if (!detectDate(line)) warnings.push(`No pude leer: «${line}»`)
        continue
      }
      push(m[1], platformOf(m[2]), m[3], line)
    }
  }

  // Si un dato aparece dos veces, vale el último
  const unique = new Map(entries.map((e) => [`${e.retail}|${e.platform}`, e]))
  return { date, entries: [...unique.values()], warnings }
}
