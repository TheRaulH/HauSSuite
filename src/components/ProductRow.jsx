import { useState } from 'react'
import { ImageOff, Trash2 } from 'lucide-react'
import { validateProduct, esCombo, tieneRegalo } from '../utils/productModel'

const inputClass =
  'w-full text-sm border border-transparent bg-transparent hover:border-gray-200 focus:bg-white focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20 rounded-lg px-1.5 py-1 outline-none transition'

const miniInputClass =
  'w-full text-xs border border-transparent bg-transparent hover:border-gray-200 focus:bg-white focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20 rounded-lg px-1.5 py-0.5 outline-none transition'

export default function ProductRow({ product, onUpdate, onDelete, onToggleSelect }) {
  const { valido } = validateProduct(product)
  // Estado local además del dato: así "+ Combo"/"+ Regalo" puede revelar los
  // campos aunque todavía estén vacíos (recién agregados a mano).
  const [showCombo, setShowCombo] = useState(esCombo(product))
  const [showRegalo, setShowRegalo] = useState(tieneRegalo(product))
  const combo = showCombo || esCombo(product)
  const regalo = showRegalo || tieneRegalo(product)

  function handleNumberChange(field, value) {
    onUpdate(product.id, { [field]: value === '' ? null : Number(value) })
  }

  function handleTextChange(field, value) {
    const trimmed = value.trim()
    onUpdate(product.id, { [field]: trimmed === '' ? null : trimmed })
  }

  return (
    <tr className={`border-b border-haus-sky/60 ${!valido ? 'bg-haus-orange/10' : 'hover:bg-haus-cream/70'}`}>
      <td className="px-2 py-2 align-top">
        <input
          type="checkbox"
          className="accent-haus-blue mt-1.5"
          aria-label={`Seleccionar ${product.nombre}`}
          checked={product.seleccionado}
          onChange={() => onToggleSelect(product.id)}
        />
      </td>
      <td className="px-2 py-2 w-32 align-top">
        <input
          className={inputClass}
          value={product.codigo ?? ''}
          placeholder="—"
          onChange={(e) => handleTextChange('codigo', e.target.value)}
          title="Código para buscar/emparejar la imagen"
        />
        {combo && (
          <input
            className={`${miniInputClass} mt-1 text-haus-blue bg-haus-sky/40`}
            value={product.codigo2 ?? ''}
            placeholder="código 2 —"
            onChange={(e) => handleTextChange('codigo2', e.target.value)}
            title="Código del 2º producto (combo)"
          />
        )}
        {regalo && (
          <input
            className={`${miniInputClass} mt-1 text-haus-blue bg-haus-sand/50`}
            value={product.regaloCodigo ?? ''}
            placeholder="código regalo —"
            onChange={(e) => handleTextChange('regaloCodigo', e.target.value)}
            title="Código del regalo"
          />
        )}
      </td>
      <td className="px-2 py-2 w-32 align-top">
        <input
          className={inputClass}
          value={product.codigoMostrar ?? ''}
          placeholder={product.codigo ?? '—'}
          onChange={(e) => handleTextChange('codigoMostrar', e.target.value)}
          title="Código a imprimir en el arte, si es distinto al de búsqueda"
        />
      </td>
      <td className="px-2 py-2 min-w-[180px] align-top">
        <input
          className={inputClass}
          value={product.nombre}
          onChange={(e) => onUpdate(product.id, { nombre: e.target.value })}
        />
        {combo && (
          <input
            className={`${miniInputClass} mt-1 text-haus-blue bg-haus-sky/40`}
            value={product.nombre2 ?? ''}
            placeholder="+ 2º producto del combo"
            onChange={(e) => handleTextChange('nombre2', e.target.value)}
            title="Nombre del 2º producto (combo)"
          />
        )}
        {regalo && (
          <input
            className={`${miniInputClass} mt-1 text-haus-blue bg-haus-sand/50`}
            value={product.regaloNombre ?? ''}
            placeholder="+ regalo"
            onChange={(e) => handleTextChange('regaloNombre', e.target.value)}
            title="Nombre del regalo"
          />
        )}
        {(!combo || !regalo) && (
          <div className="flex gap-2 mt-1">
            {!combo && (
              <button
                type="button"
                onClick={() => setShowCombo(true)}
                className="text-[11px] font-medium text-haus-blue hover:underline"
              >
                + Combo
              </button>
            )}
            {!regalo && (
              <button
                type="button"
                onClick={() => setShowRegalo(true)}
                className="text-[11px] font-medium text-haus-blue hover:underline"
              >
                + Regalo
              </button>
            )}
          </div>
        )}
      </td>
      <td className="px-2 py-2 w-24 align-top">
        <input
          type="number"
          className={`${inputClass} font-semibold text-haus-blue`}
          value={product.precio ?? ''}
          onChange={(e) => handleNumberChange('precio', e.target.value)}
        />
      </td>
      <td className="px-2 py-2 w-28 align-top">
        <input
          type="number"
          placeholder="—"
          className={inputClass}
          value={product.precioAntes ?? ''}
          onChange={(e) => handleNumberChange('precioAntes', e.target.value)}
        />
      </td>
      <td className="px-2 py-2 w-16 align-top">
        <input
          type="number"
          className={inputClass}
          value={product.cuotas ?? ''}
          onChange={(e) => handleNumberChange('cuotas', e.target.value)}
        />
      </td>
      <td className="px-2 py-2 text-center w-24 align-top">
        <div className="flex justify-center gap-1">
          <Thumb src={product.imagen} title="Imagen principal" />
          {combo && <Thumb src={product.imagen2} title="Imagen 2º producto" />}
          {regalo && <Thumb src={product.regaloImagen} title="Imagen del regalo" />}
        </div>
      </td>
      <td className="px-2 py-2 text-center w-20 align-top">
        <button
          type="button"
          onClick={() => onDelete(product.id)}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          title="Eliminar producto"
          aria-label={`Eliminar ${product.nombre}`}
        >
          <Trash2 size={14} aria-hidden /> Eliminar
        </button>
      </td>
    </tr>
  )
}

function Thumb({ src, title }) {
  return src ? (
    <img src={src} alt="" title={title} className="w-9 h-9 object-contain bg-white rounded-lg border border-haus-sky" />
  ) : (
    <span title={`${title}: falta`} className="w-9 h-9 rounded-lg bg-haus-orange/10 text-haus-orange flex items-center justify-center">
      <ImageOff size={16} aria-hidden />
    </span>
  )
}
