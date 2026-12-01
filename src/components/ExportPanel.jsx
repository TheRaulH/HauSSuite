import { useState } from 'react'
import { Archive, LoaderCircle } from 'lucide-react'
import { Card, StepHeading, btnPrimary } from '../suite/ui'
import { exportImagesAsZip } from '../utils/zipGenerator'

export default function ExportPanel({ images }) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState('')

  if (images.length === 0) return null

  async function handleExport() {
    setIsExporting(true)
    setError('')
    try {
      await exportImagesAsZip(images)
    } catch (err) {
      console.error(err)
      setError('No se pudo generar el ZIP.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Card aria-label="Descargar" className="ring-2 ring-haus-olive/30">
      <StepHeading
        title="Listo para descargar"
        hint={`${images.length} imágenes generadas`}
        aside={
          <button type="button" onClick={handleExport} disabled={isExporting} className={btnPrimary}>
            {isExporting ? (
              <>
                <LoaderCircle size={16} className="animate-spin" aria-hidden /> Preparando ZIP...
              </>
            ) : (
              <>
                <Archive size={16} aria-hidden /> Descargar ZIP
              </>
            )}
          </button>
        }
      />

      <div className="flex gap-2 overflow-x-auto py-1">
        {images.slice(0, 24).map((img, i) => (
          <img
            key={`${img.fileName}-${i}`}
            src={img.dataUrl}
            alt={img.fileName}
            title={img.fileName}
            className="w-32 h-32 object-contain bg-haus-cream rounded-2xl border border-haus-sky flex-shrink-0"
          />
        ))}
        {images.length > 24 && (
          <div className="w-32 h-32 flex items-center justify-center text-sm font-medium text-haus-blue flex-shrink-0 border-2 border-dashed border-haus-sky bg-haus-cream/60 rounded-2xl">
            +{images.length - 24}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </Card>
  )
}
