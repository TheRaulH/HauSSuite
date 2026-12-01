import { useRef, useState } from 'react'
import { CircleCheck, FolderOpen, ImagePlus, LoaderCircle, TriangleAlert } from 'lucide-react'
import { Card, StepHeading, Chip, btnPrimary, btnSecondary } from '../suite/ui'
import { isDirectoryPickerSupported, pickImageFolder, matchImagesToProducts } from '../utils/imageManager'

/**
 * Selección de imágenes para emparejar por código (punto 7-8 del documento).
 *  - "Seleccionar carpeta de productos": recorre TODA la carpeta y sus
 *    subcarpetas (ej. PRODUCTOS/marca/categoría) de una sola vez. Si el
 *    mismo código aparece repetido en varias subcarpetas (historial a lo
 *    largo del tiempo), se usa automáticamente la imagen más reciente.
 *  - "Seleccionar imágenes": selección manual archivo por archivo, útil
 *    para sumar una imagen suelta (por ejemplo, recién descargada de
 *    internet) que no está en esa carpeta.
 */
export default function ImageUploader({ products, onImagesMatched, step }) {
  const fileInputRef = useRef(null)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')
  const [isScanning, setIsScanning] = useState(false)

  async function handleFolderPick() {
    setError('')
    setIsScanning(true)
    try {
      const files = await pickImageFolder()
      applyMatch(files)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error(err)
        setError('No se pudo leer la carpeta seleccionada.')
      }
    } finally {
      setIsScanning(false)
    }
  }

  function handleFilesPick(e) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = '' // permite volver a elegir la misma selección después
    if (files.length > 0) applyMatch(files)
  }

  function applyMatch(files) {
    if (files.length === 0) {
      setError('No se encontraron imágenes en la selección.')
      return
    }
    const result = matchImagesToProducts(products, files)
    onImagesMatched(result.matched)
    setSummary({
      matched: result.matched.length,
      unmatchedSlots: result.unmatchedSlots.length,
      unmatchedFiles: result.unmatchedFiles.length,
      productsWithoutCode: result.productsWithoutCode.length,
    })
    setError('')
  }

  const hasCodedProducts = products.some((p) => p.codigo)

  return (
    <Card aria-label="Asociar imágenes por código">
      <StepHeading
        step={step}
        title="Asociar imágenes por código"
        hint="Se busca en la carpeta cada código del producto; si hay repetidos, gana la imagen más reciente."
        aside={
          !hasCodedProducts && (
            <Chip tone="orange">
              <TriangleAlert size={13} aria-hidden /> Ningún producto tiene código
            </Chip>
          )
        }
      />
      {!hasCodedProducts && (
        <p className="text-xs text-[#a14400] -mt-2">
          Ninguno de tus productos tiene código — no se podrán emparejar automáticamente.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {isDirectoryPickerSupported() && (
          <button type="button" onClick={handleFolderPick} disabled={isScanning} className={btnPrimary}>
            {isScanning ? (
              <>
                <LoaderCircle size={16} className="animate-spin" aria-hidden /> Escaneando carpeta...
              </>
            ) : (
              <>
                <FolderOpen size={16} aria-hidden /> Seleccionar carpeta de productos
              </>
            )}
          </button>
        )}
        <button type="button" onClick={() => fileInputRef.current?.click()} className={btnSecondary}>
          <ImagePlus size={16} aria-hidden /> Seleccionar imágenes
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          className="hidden"
          onChange={handleFilesPick}
        />
        {!isDirectoryPickerSupported() && (
          <span className="text-xs text-gray-500">
            Tu navegador no soporta elegir una carpeta completa — selecciona las imágenes a la vez.
          </span>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600 flex items-center gap-1.5">
          <TriangleAlert size={15} aria-hidden /> {error}
        </p>
      )}

      {summary && (
        <div className="flex flex-col gap-1.5 text-sm bg-haus-cream/70 rounded-2xl px-4 py-3" aria-live="polite">
          <p className="text-[#4b5636] font-medium flex items-center gap-1.5">
            <CircleCheck size={16} aria-hidden /> {summary.matched} imágenes emparejadas por código
          </p>
          {summary.unmatchedSlots > 0 && (
            <p className="text-[#a14400] flex items-center gap-1.5">
              <TriangleAlert size={15} aria-hidden /> {summary.unmatchedSlots} imágenes (producto, combo o regalo) con código sin encontrar
            </p>
          )}
          {summary.unmatchedFiles > 0 && (
            <p className="text-gray-500">
              {summary.unmatchedFiles} imágenes seleccionadas no correspondieron a ningún producto
            </p>
          )}
          {summary.productsWithoutCode > 0 && (
            <p className="text-gray-500">
              {summary.productsWithoutCode} productos no tienen código y no se pueden emparejar así
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
