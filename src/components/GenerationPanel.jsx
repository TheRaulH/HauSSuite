import { useState } from 'react'
import { LayoutTemplate, LoaderCircle, PackageOpen, Sparkles, TriangleAlert } from 'lucide-react'
import { Card, StepHeading, EmptyBox, btnPrimary } from '../suite/ui'
import { renderTemplateToPng } from '../utils/imageGenerator'

// No se generan todas las imágenes a la vez (la app es 100% local, sin
// backend, y con muchos productos podría consumir demasiada RAM). Se
// procesan en bloques de 5, uno detrás de otro.
const BATCH_SIZE = 1

// Función para convertir una URL blob (o cualquier URL) a Base64
async function urlToBase64(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error al convertir la imagen a Base64:", error);
    throw error;
  }
}

/**
 * Genera un PNG por cada combinación producto × plantilla seleccionada,
 * en bloques, mostrando progreso en tiempo real, y entrega el resultado
 * final al padre (App.jsx) vía onComplete para que ExportPanel arme el ZIP.
 */
export default function GenerationPanel({ products, templates, onComplete, step }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [failedCount, setFailedCount] = useState(0)

  const totalToGenerate = products.length * templates.length

  async function handleGenerate() {
    setIsGenerating(true)
    setFailedCount(0)

    const tasks = []
    for (const product of products) {
      for (const template of templates) {
        tasks.push({ product, template })
      }
    }

    const total = tasks.length
    let done = 0
    let failed = 0
    const results = []

    setProgress({ done: 0, total })

    for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
      const batch = tasks.slice(i, i + BATCH_SIZE)

      const batchResults = await Promise.all(
        batch.map(async ({ product, template }) => {
          try {

            // 1. Convertimos la imagen conflictiva a Base64 seguro
            const imagenSeguraBase64 = await urlToBase64(product.imagen);

            // 2. Pasamos la imagen segura a tu generador
            const dataUrl = await renderTemplateToPng(
              template.Component,
              { product, image: imagenSeguraBase64 }, // <-- Usamos la imagen segura aquí
              { width: template.width, height: template.height }
            )

             
            return {
              productId: product.id,
              nombre: product.nombre,
              plantilla: template.nombre,
              dataUrl,
              fileName: buildFileName(product, template),
            }
          } catch (err) {
            console.error('No se pudo generar', product.nombre, template.nombre, err)
            failed++
            return null
          } finally {
            done++
            setProgress({ done, total })
          }
        })
      )

      results.push(...batchResults.filter(Boolean))
    }

    setFailedCount(failed)
    setIsGenerating(false)
    onComplete(results)
  }

  if (templates.length === 0) {
    return (
      <EmptyBox icon={LayoutTemplate}>
        Selecciona al menos una plantilla ("Usar para generar") para poder generar artes.
      </EmptyBox>
    )
  }

  if (products.length === 0) {
    return (
      <EmptyBox icon={PackageOpen}>
        Selecciona al menos un producto en la tabla para generar.
      </EmptyBox>
    )
  }

  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <Card aria-label="Generar artes">
      <StepHeading
        step={step}
        title="Generar artes"
        hint="Un PNG por cada producto × plantilla. Todo se genera en tu equipo."
        aside={
          <span className="text-sm text-gray-600">
            {products.length} producto{products.length !== 1 ? 's' : ''} × {templates.length} plantilla
            {templates.length > 1 ? 's' : ''} = <strong className="text-haus-blue">{totalToGenerate} imágenes</strong>
          </span>
        }
      />

      {!isGenerating ? (
        <button type="button" onClick={handleGenerate} className={`self-start ${btnPrimary}`}>
          <Sparkles size={16} aria-hidden /> Generar seleccionados
        </button>
      ) : (
        <div className="flex flex-col gap-2" aria-live="polite">
          <div
            className="w-full h-2 bg-haus-sky rounded-full overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div
              className="h-full bg-haus-blue transition-all duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-sm text-haus-blue flex items-center gap-2">
            <LoaderCircle size={15} className="animate-spin" aria-hidden />
            Generando {progress.done} de {progress.total}... ({percent}%)
          </p>
        </div>
      )}

      {!isGenerating && failedCount > 0 && (
        <p className="text-sm text-[#a14400] bg-haus-orange/10 rounded-2xl px-4 py-2.5 flex items-center gap-2">
          <TriangleAlert size={15} aria-hidden />
          {failedCount} imágenes no se pudieron generar — revisa la consola del navegador.
        </p>
      )}
    </Card>
  )
}

function buildFileName(product, template) {
  const base = String(product.codigo || product.id || product.nombre || 'producto')
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '_')
  const plantilla = String(template.nombre || template.id)
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '_')
  return `${base}-${plantilla}.png`
}
