import { useMemo, useRef, useState } from 'react'
import { CircleCheck, ClipboardPaste, LoaderCircle, PencilLine, Plus, Save, TriangleAlert, X } from 'lucide-react'
import { NETWORK_LIST, NetworkIcon } from './networks'
import { OUR_RETAIL, cutLabel, listRetails, previousCut, suggestCutDate } from './calculations'
import { normalizeRetail, parseCutData, parseFollowers } from './parseCutData'
import { formatInt, formatSigned } from '../format'

const cellKey = (retail, platform) => `${retail}|${platform}`
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))

const PASTE_HELP = [
  ['Tabla de Excel', 'Retail, Facebook, Instagram y TikTok en columnas; una fila por retail.'],
  ['SQL de la plantilla', 'El mismo texto que copias hoy, con los NULL reemplazados por números.'],
  ['Una línea por dato', 'Ejemplo: CAMSA facebook 936000'],
]

/**
 * "Nuevo cierre": llena los seguidores de cada retail a mano o pegando datos,
 * y los guarda en Supabase con el botón "Guardar cierre".
 */
export default function NewCutModal({ rows, cortes, onClose, onSave, onSaved }) {
  const [date, setDate] = useState(() => suggestCutDate(rows))
  const [retails, setRetails] = useState(() => listRetails(rows))
  const [values, setValues] = useState({})
  const [tab, setTab] = useState('manual')
  const [pasteText, setPasteText] = useState('')
  const [newRetail, setNewRetail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputs = useRef({})

  const parsed = useMemo(() => parseCutData(pasteText), [pasteText])
  const dateOk = isDate(date)
  const cutExists = dateOk && cortes.includes(date)

  // Corte anterior a la fecha elegida: sirve de referencia (placeholder y variación)
  const prevMap = useMemo(() => {
    const prev = dateOk ? previousCut(cortes, date) : null
    return new Map(rows.filter((r) => r.date === prev).map((r) => [cellKey(r.retail, r.platform), r.followers]))
  }, [rows, cortes, date, dateOk])

  const total = retails.length * NETWORK_LIST.length
  const cells = retails.flatMap((retail) =>
    NETWORK_LIST.map((n) => {
      const raw = (values[cellKey(retail, n.id)] ?? '').trim()
      return { retail, platform: n.id, raw, followers: raw === '' ? null : parseFollowers(raw) }
    })
  )
  const filled = cells.filter((c) => c.followers != null)
  const invalid = cells.filter((c) => c.raw !== '' && c.followers == null)

  function setCell(retail, platform, value) {
    setValues((prev) => ({ ...prev, [cellKey(retail, platform)]: value }))
  }

  function normalizeCell(retail, platform) {
    const raw = values[cellKey(retail, platform)]
    const n = parseFollowers(raw)
    if (n != null) setCell(retail, platform, String(n))
  }

  // Enter baja a la fila siguiente de la misma red, para llenar columna por columna
  function onCellKeyDown(e, retail, platform) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const next = retails[retails.indexOf(retail) + 1]
    inputs.current[cellKey(next ?? retails[0], platform)]?.focus()
  }

  function addRetail(name) {
    const clean = normalizeRetail(name)
    if (!clean || retails.includes(clean)) return false
    setRetails((prev) => [...prev, clean])
    return true
  }

  function removeRetail(retail) {
    setRetails((prev) => prev.filter((r) => r !== retail))
    setValues((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(`${retail}|`))))
  }

  function loadExisting() {
    const next = {}
    rows
      .filter((r) => r.date === date)
      .forEach((r) => {
        if (!retails.includes(r.retail)) setRetails((prev) => (prev.includes(r.retail) ? prev : [...prev, r.retail]))
        next[cellKey(r.retail, r.platform)] = String(r.followers)
      })
    setValues(next)
  }

  function applyPaste() {
    const known = new Set(retails)
    const next = { ...values }
    const added = []
    parsed.entries.forEach((e) => {
      if (!known.has(e.retail) && !added.includes(e.retail)) added.push(e.retail)
      next[cellKey(e.retail, e.platform)] = String(e.followers)
    })
    if (added.length > 0) setRetails((prev) => [...prev, ...added])
    setValues(next)
    if (parsed.date && isDate(parsed.date)) setDate(parsed.date)
    setTab('manual')
  }

  async function handleSave() {
    if (!dateOk) return setError('Elige la fecha del corte.')
    if (invalid.length > 0) return setError('Hay números que no se entienden (marcados en rojo). Corrígelos para guardar.')
    if (filled.length === 0) return setError('Llena al menos un dato para guardar el cierre.')
    setBusy(true)
    setError('')
    try {
      await onSave(date, filled.map((c) => ({ retail: c.retail, platform: c.platform, followers: c.followers })))
      onSaved(date)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const missing = total - filled.length
  const tabBtn = (id, Icon, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`inline-flex items-center gap-2 px-4 py-1.5 text-sm rounded-full border-2 transition-colors ${
        tab === id ? 'border-haus-blue text-haus-blue bg-white font-semibold' : 'border-transparent bg-haus-cream text-gray-600 hover:bg-haus-sky'
      }`}
    >
      <Icon size={15} aria-hidden /> {label}
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-cut-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-3xl rounded-bl-none bg-white shadow-xl"
      >
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-3 border-b border-haus-sky p-5">
          <div>
            <h3 id="new-cut-title" className="text-lg font-semibold text-haus-blue">
              Nuevo cierre
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">Registra los seguidores actuales de cada retail y guárdalos en el reporte.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar"
            className="rounded-full p-1.5 text-gray-500 hover:bg-haus-sky hover:text-haus-blue disabled:opacity-50"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          {/* Fecha del corte */}
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-gray-700">Fecha del corte</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20"
              />
            </label>
            {dateOk && <span className="mb-2 rounded-full bg-haus-sand px-3 py-1 text-xs text-haus-blue">{cutLabel(date)}</span>}
          </div>

          {cutExists && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-haus-orange/10 px-4 py-2.5 text-sm text-[#a14400]">
              <TriangleAlert size={15} aria-hidden />
              <span>Ya existe un cierre con esa fecha: al guardar se actualizarán sus datos.</span>
              <button type="button" onClick={loadExisting} className="font-semibold underline">
                Cargar los datos actuales
              </button>
            </p>
          )}

          {/* Pestañas */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Forma de llenar los datos">
            {tabBtn('manual', PencilLine, 'Llenar a mano')}
            {tabBtn('paste', ClipboardPaste, 'Pegar datos')}
          </div>

          {tab === 'manual' ? (
            <>
              <div className="overflow-x-auto rounded-2xl border border-haus-sky">
                <table className="w-full min-w-[560px] text-left">
                  <thead className="bg-haus-cream text-xs uppercase tracking-wide text-haus-blue">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Retail</th>
                      {NETWORK_LIST.map((n) => (
                        <th key={n.id} className="px-3 py-2.5 font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                              style={{ background: n.background }}
                              aria-hidden
                            >
                              <NetworkIcon id={n.id} size={11} />
                            </span>
                            {n.label}
                          </span>
                        </th>
                      ))}
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-haus-sky/60">
                    {retails.map((retail) => (
                      <tr key={retail} className={retail === OUR_RETAIL ? 'bg-haus-sand/40' : ''}>
                        <th scope="row" className="px-3 py-2 text-sm font-semibold text-gray-800">
                          {retail}
                          {retail === OUR_RETAIL && (
                            <span className="ml-2 rounded-full bg-haus-blue px-2 py-0.5 text-[10px] font-medium text-white">Nosotros</span>
                          )}
                        </th>
                        {NETWORK_LIST.map((n) => {
                          const key = cellKey(retail, n.id)
                          const raw = values[key] ?? ''
                          const num = raw.trim() === '' ? null : parseFollowers(raw)
                          const bad = raw.trim() !== '' && num == null
                          const prev = prevMap.get(key)
                          return (
                            <td key={n.id} className="px-2 py-1.5 align-top">
                              <input
                                ref={(el) => {
                                  inputs.current[key] = el
                                }}
                                inputMode="numeric"
                                value={raw}
                                placeholder={prev != null ? formatInt(prev) : '0'}
                                aria-label={`${retail}, seguidores en ${n.label}`}
                                aria-invalid={bad}
                                onChange={(e) => setCell(retail, n.id, e.target.value)}
                                onBlur={() => normalizeCell(retail, n.id)}
                                onKeyDown={(e) => onCellKeyDown(e, retail, n.id)}
                                className={`w-full rounded-xl border px-3 py-1.5 text-sm tabular-nums outline-none transition focus:ring-2 ${
                                  bad
                                    ? 'border-red-400 bg-red-50 focus:ring-red-200'
                                    : 'border-gray-300 focus:border-haus-blue focus:ring-haus-blue/20'
                                }`}
                              />
                              <span className="mt-0.5 block min-h-4 px-1 text-[11px] text-gray-500">
                                {bad
                                  ? 'No se entiende este número'
                                  : num != null && prev != null
                                    ? (
                                        <span className={num - prev >= 0 ? 'text-[#4b5636]' : 'text-[#a14400]'}>
                                          {formatSigned(num - prev)} vs. corte anterior
                                        </span>
                                      )
                                    : prev != null
                                      ? 'Anterior: ' + formatInt(prev)
                                      : ''}
                              </span>
                            </td>
                          )
                        })}
                        <td className="pr-2 text-right align-top">
                          {!rows.some((r) => r.retail === retail) && (
                            <button
                              type="button"
                              onClick={() => removeRetail(retail)}
                              aria-label={`Quitar ${retail}`}
                              className="mt-1.5 rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <X size={14} aria-hidden />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (addRetail(newRetail)) setNewRetail('')
                }}
              >
                <input
                  value={newRetail}
                  onChange={(e) => setNewRetail(e.target.value)}
                  placeholder="Otro retail (opcional)"
                  maxLength={60}
                  className="w-56 rounded-full border border-gray-300 px-4 py-1.5 text-sm outline-none focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20"
                />
                <button
                  type="submit"
                  disabled={!normalizeRetail(newRetail)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 hover:bg-haus-sky hover:text-haus-blue disabled:opacity-40"
                >
                  <Plus size={14} aria-hidden /> Agregar retail
                </button>
                <span className="text-xs text-gray-500">Tip: Enter baja a la siguiente fila de la misma red. Acepta 936.000, 12k o 1,2 M.</span>
              </form>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={9}
                spellCheck={false}
                placeholder={'Pega aquí los datos del cierre…\n\nRetail\tFacebook\tInstagram\tTikTok\nCAMSA\t936.000\t450.200\t12.000'}
                className="w-full resize-y rounded-2xl border border-gray-300 p-3 font-mono text-xs outline-none transition focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20"
              />

              {pasteText.trim() === '' ? (
                <ul className="grid gap-2 sm:grid-cols-3">
                  {PASTE_HELP.map(([title, text]) => (
                    <li key={title} className="rounded-2xl bg-haus-cream p-3 text-xs text-gray-600">
                      <strong className="block text-haus-blue">{title}</strong>
                      {text}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col gap-2" aria-live="polite">
                  <p
                    className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm ${
                      parsed.entries.length > 0 ? 'bg-haus-olive/10 text-[#4b5636]' : 'bg-haus-orange/10 text-[#a14400]'
                    }`}
                  >
                    {parsed.entries.length > 0 ? <CircleCheck size={16} aria-hidden /> : <TriangleAlert size={16} aria-hidden />}
                    {parsed.entries.length > 0
                      ? `Se leyeron ${parsed.entries.length} datos${parsed.date ? ` del corte ${parsed.date}` : ''}.`
                      : 'No encontré datos en este texto. Revisa los formatos aceptados.'}
                  </p>
                  {parsed.warnings.length > 0 && (
                    <ul className="max-h-24 space-y-0.5 overflow-y-auto px-1 text-xs text-[#a14400]">
                      {parsed.warnings.slice(0, 8).map((w) => (
                        <li key={w}>• {w}</li>
                      ))}
                      {parsed.warnings.length > 8 && <li>• …y {parsed.warnings.length - 8} avisos más</li>}
                    </ul>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={applyPaste}
                disabled={parsed.entries.length === 0}
                className="self-start inline-flex items-center gap-2 rounded-full rounded-bl-none bg-haus-sand px-5 py-2 text-sm font-medium text-haus-blue hover:bg-haus-sand/70 disabled:opacity-40"
              >
                <ClipboardPaste size={15} aria-hidden /> Pasar a la tabla para revisar
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden /> {error}
            </p>
          )}
        </div>

        {/* Pie */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-haus-sky p-5">
          <div className="min-w-0 flex-1 basis-48">
            <div className="h-2 overflow-hidden rounded-full bg-haus-sky" aria-hidden>
              <div className="h-full rounded-full bg-haus-blue transition-all" style={{ width: `${total ? (filled.length / total) * 100 : 0}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {filled.length} de {total} datos llenos
              {missing > 0 && filled.length > 0 ? ' · los vacíos no se guardan' : ''}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-haus-sky hover:text-haus-blue disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy || filled.length === 0}
              className="inline-flex items-center gap-2 rounded-full rounded-bl-none bg-haus-blue px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />}
              {busy ? 'Guardando…' : 'Guardar cierre'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
