import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { formatCodigoBuscar, normalizeDescripcion } from '../../../utils/catalogModel'

const INPUT =
  'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20'

function formatError(error) {
  if (error?.code === '23505') return 'Ya existe un registro con esos datos en el catálogo.'
  if (error?.code === '42501' || error?.code === 'PGRST301') return 'No tienes permisos para agregar productos en Supabase.'
  return error?.message || 'Ocurrió un error inesperado.'
}

/**
 * Modal para agregar al catálogo un producto que apareció como "sin catálogo".
 * Llega con la descripción completa y el código de búsqueda ya rellenados
 * (la misma descripción, sin las "/": "c/cafe" -> "ccafe"). Mientras no se edite
 * el código a mano, sigue a la descripción.
 */
export default function AddToCatalogModal({ description, entries, createEntry, onClose, onSaved }) {
  const [descripcion, setDescripcion] = useState(description)
  const [codigoBuscar, setCodigoBuscar] = useState(() => formatCodigoBuscar(description))
  const [codigoMostrar, setCodigoMostrar] = useState('')
  const [codigoEditado, setCodigoEditado] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  function handleDescripcion(value) {
    setDescripcion(value)
    if (!codigoEditado) setCodigoBuscar(formatCodigoBuscar(value))
  }

  function handleCodigoBuscar(value) {
    setCodigoEditado(true)
    setCodigoBuscar(formatCodigoBuscar(value))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const desc = descripcion.trim()
    const buscar = formatCodigoBuscar(codigoBuscar)
    const mostrar = codigoMostrar.trim()

    if (!desc || !buscar) {
      setError('La descripción y el código de búsqueda son obligatorios.')
      return
    }

    const normalized = normalizeDescripcion(desc)
    const duplicate = entries.find((entry) => normalizeDescripcion(entry.descripcion) === normalized)
    if (duplicate) {
      setError(`Ya existe un producto con esa descripción: ${duplicate.descripcion}.`)
      return
    }

    setBusy(true)
    setError('')
    try {
      const created = await createEntry({ descripcion: desc, codigo_buscar: buscar, codigo_mostrar: mostrar || null })
      onSaved(created)
    } catch (err) {
      setError(formatError(err))
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-catalog-title"
        className="w-full max-w-lg rounded-3xl rounded-bl-none bg-white p-6 shadow-xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="add-catalog-title" className="text-lg font-semibold text-haus-blue">
              Agregar al catálogo
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Después de guardar, el producto se busca solo en tu carpeta de imágenes.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar"
            className="p-1.5 rounded-full text-gray-500 hover:bg-haus-sky hover:text-haus-blue disabled:opacity-50"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">
            Descripción <span className="text-red-500">*</span>
          </span>
          <input
            autoFocus
            value={descripcion}
            onChange={(e) => handleDescripcion(e.target.value)}
            maxLength={1000}
            required
            className={INPUT}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">
            Código buscar <span className="text-red-500">*</span>
          </span>
          <input
            value={codigoBuscar}
            onChange={(e) => handleCodigoBuscar(e.target.value)}
            maxLength={255}
            required
            className={`${INPUT} font-mono`}
          />
          <span className="mt-1 block text-xs text-gray-500">Se llena con la descripción; las “/” se quitan solas.</span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">Código mostrar</span>
          <input
            value={codigoMostrar}
            onChange={(e) => setCodigoMostrar(e.target.value)}
            maxLength={255}
            placeholder="Opcional. Ej. OST-123456"
            className={INPUT}
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-sm font-medium text-gray-700 rounded-full border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 text-sm font-medium text-white bg-haus-blue hover:opacity-90 rounded-full rounded-bl-none disabled:opacity-50"
          >
            {busy ? 'Guardando…' : 'Agregar al catálogo'}
          </button>
        </div>
      </form>
    </div>
  )
}
