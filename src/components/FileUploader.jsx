import { useState } from 'react'
import { CircleCheck, FileSpreadsheet, TriangleAlert } from 'lucide-react'
import { Card, StepHeading, Chip, btnPrimary, btnSecondary } from '../suite/ui'
import { readSpreadsheet, detectColumnMapping, buildProducts, aplicarRegaloDePrimeraFila } from '../utils/excelParser'
import { aplicarCatalogoAProductos } from '../utils/catalogModel'
import { ALL_FIELDS, ALL_FIELDS_COMBO, REQUIRED_FIELDS, FIELD_LABELS } from '../utils/productModel'

const MODES = [
  { id: 'simple', label: 'Producto individual', hint: 'Un producto por fila del archivo.' },
  { id: 'regalo', label: 'Con regalo', hint: 'La primera fila del archivo es el regalo que se aplica a todos los productos.' },
  { id: 'combo', label: 'Combo (2 productos por fila)', hint: 'Cada fila trae dos productos que se muestran juntos en el arte.' },
]

/**
 * Flujo:
 *  1) el usuario elige el modo de importación (simple / con regalo / combo)
 *  2) sube un .xlsx/.xls/.csv
 *  3) se detectan encabezados y se propone un mapeo automático de columnas
 *     (el modo "combo" pide columnas extra para el 2º producto)
 *  4) el usuario confirma/corrige el mapeo
 *  5) se normalizan las filas a productos:
 *       - simple/combo: tal cual
 *       - regalo: la PRIMERA fila se trata como el regalo (nombre+código,
 *         sin precio) y se aplica al resto — ver aplicarRegaloDePrimeraFila
 *     y luego, para cualquier producto que haya quedado SIN código, se
 *     busca su nombre en el catálogo de códigos (ver CatalogManager) y se
 *     completa automáticamente antes de entregarlos al padre vía onImport
 */
export default function FileUploader({ onImport, catalogLookup, step }) {
  const [mode, setMode] = useState('simple')
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState([])
  const [rows, setRows] = useState([])
  const [mapping, setMapping] = useState(null)
  const [error, setError] = useState('')
  const [lastResult, setLastResult] = useState(null)

  const fields = mode === 'combo' ? ALL_FIELDS_COMBO : ALL_FIELDS
  const isMapping = mapping !== null

  function handleModeChange(nextMode) {
    setMode(nextMode)
    resetState()
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setFileName(file.name)
    setLastResult(null)

    try {
      const { headers: detectedHeaders, rows: detectedRows } = await readSpreadsheet(file)
      if (detectedHeaders.length === 0) {
        setError('El archivo no tiene datos que se puedan leer.')
        return
      }
      setHeaders(detectedHeaders)
      setRows(detectedRows)
      setMapping(detectColumnMapping(detectedHeaders, fields))
    } catch (err) {
      console.error(err)
      setError('No se pudo leer el archivo. Verifica que sea .xlsx, .xls o .csv')
    } finally {
      e.target.value = '' // permite volver a subir el mismo archivo si se cancela
    }
  }

  function handleMappingChange(field, header) {
    setMapping((prev) => ({ ...prev, [field]: header || null }))
  }

  function handleConfirm() {
    const missing = REQUIRED_FIELDS.filter((field) => !mapping[field])
    if (mode === 'combo' && !mapping.nombre2) missing.push('nombre2')
    if (missing.length > 0) {
      setError(`Faltan columnas obligatorias: ${missing.map((f) => FIELD_LABELS[f] ?? f).join(', ')}`)
      return
    }

    let productos = buildProducts(rows, mapping, fields)

    if (mode === 'regalo') {
      const { regalo, productos: conRegalo } = aplicarRegaloDePrimeraFila(productos)
      if (!regalo) {
        setError('No se detectó ninguna fila para usar como regalo.')
        return
      }
      productos = conRegalo
    }

    let catalogSummary = null
    if (catalogLookup) {
      const { productos: conCatalogo, matched, total } = aplicarCatalogoAProductos(productos, catalogLookup)
      productos = conCatalogo
      if (total > 0) catalogSummary = { matched, total }
    }

    onImport(productos)
    setLastResult({ count: productos.length, catalogSummary })
    resetState()
  }

  function handleCancel() {
    resetState()
  }

  function resetState() {
    setFileName('')
    setHeaders([])
    setRows([])
    setMapping(null)
    setError('')
  }

  const currentMode = MODES.find((m) => m.id === mode)

  return (
    <Card aria-label="Cargar productos">
      <StepHeading step={step} title="Cargar productos" hint="Excel o CSV → asocias las columnas → se completan los códigos con el catálogo" />

      <div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Modo de importación">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              disabled={isMapping}
              aria-pressed={mode === m.id}
              className={`px-4 py-1.5 text-sm rounded-full border-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === m.id
                  ? 'border-haus-blue text-haus-blue bg-white font-semibold'
                  : 'border-transparent bg-haus-cream text-gray-600 hover:bg-haus-sky'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2 px-1">{currentMode.hint}</p>
      </div>

      {!isMapping ? (
        <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-haus-blue/30 bg-haus-cream/60 rounded-3xl rounded-bl-none py-10 cursor-pointer hover:border-haus-blue hover:bg-haus-sky/40 transition-colors focus-within:ring-2 focus-within:ring-haus-blue/40">
          <span className="w-11 h-11 rounded-full bg-haus-sky text-haus-blue flex items-center justify-center mb-1">
            <FileSpreadsheet size={22} aria-hidden />
          </span>
          <span className="text-haus-blue font-semibold">Cargar Excel / CSV</span>
          <span className="text-sm text-gray-500">.xlsx, .xls o .csv</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="sr-only"
            onChange={handleFileChange}
          />
        </label>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="font-medium text-gray-800 flex items-center gap-2 flex-wrap">
              Asocia las columnas de <Chip tone="sand">{fileName}</Chip>
            </h4>
            <span className="text-sm text-gray-500">{rows.length} filas detectadas</span>
          </div>

          {mode === 'regalo' && (
            <p className="text-sm bg-haus-sand/60 text-haus-blue rounded-2xl px-4 py-3">
              La <strong>primera fila</strong> del archivo se va a usar como el regalo: se toma su
              nombre y código, y se ignora su precio. El resto de las filas son los productos
              reales, cada uno con ese mismo regalo aplicado.
            </p>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {fields.map((field) => (
              <div key={field} className="flex flex-col gap-1">
                <label className="text-sm text-gray-600" htmlFor={`map-${field}`}>
                  {FIELD_LABELS[field]}
                  {(REQUIRED_FIELDS.includes(field) || (mode === 'combo' && field === 'nombre2')) && (
                    <span className="text-red-500"> *</span>
                  )}
                </label>
                <select
                  id={`map-${field}`}
                  className="border border-gray-300 rounded-xl px-3 py-2 text-sm bg-white outline-none transition focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20"
                  value={mapping[field] ?? ''}
                  onChange={(e) => handleMappingChange(field, e.target.value)}
                >
                  <option value="">— Ninguno —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {error && (
            <p className="text-sm text-red-600 flex items-center gap-1.5">
              <TriangleAlert size={15} aria-hidden /> {error}
            </p>
          )}

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={handleCancel} className={btnSecondary}>
              Cancelar
            </button>
            <button type="button" onClick={handleConfirm} className={btnPrimary}>
              Importar productos
            </button>
          </div>
        </div>
      )}

      {error && !isMapping && (
        <p className="text-sm text-red-600 flex items-center gap-1.5">
          <TriangleAlert size={15} aria-hidden /> {error}
        </p>
      )}

      {!isMapping && lastResult && (
        <p className="text-sm text-[#4b5636] bg-haus-olive/10 rounded-2xl px-4 py-2.5 flex items-start gap-2">
          <CircleCheck size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            {lastResult.count} productos importados.
            {lastResult.catalogSummary &&
              ` Catálogo: ${lastResult.catalogSummary.matched} de ${lastResult.catalogSummary.total} código(s) encontrados automáticamente.`}
          </span>
        </p>
      )}
    </Card>
  )
}
