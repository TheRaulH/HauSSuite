/**
 * Piezas visuales compartidas del Generador de carruseles y del Catálogo.
 * Línea gráfica Hauscenter (Modo Experto): azul de base, arena y azul apoyo como soporte,
 * formas del isotipo (círculo y rectángulo con tres esquinas redondeadas y una recta).
 */

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-haus-blue hover:opacity-90 rounded-full rounded-bl-none disabled:opacity-40 disabled:cursor-not-allowed transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-haus-blue/40 focus-visible:ring-offset-2'

export const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-full border border-gray-300 text-gray-600 hover:bg-haus-sky hover:text-haus-blue disabled:opacity-40 disabled:cursor-not-allowed transition-colors outline-none focus-visible:ring-2 focus-visible:ring-haus-blue/40'

export const inputCls =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-haus-blue focus:ring-2 focus:ring-haus-blue/20'

/** Tarjeta base: tres esquinas redondeadas al máximo, la inferior izquierda recta. */
export function Card({ children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`bg-white border border-haus-sky rounded-3xl rounded-bl-none p-5 flex flex-col gap-4 ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/** Título de una tarjeta: círculo numerado (si hay paso), título y espacio a la derecha para datos o acciones. */
export function StepHeading({ step, title, hint, aside }) {
  return (
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div className="flex items-start gap-2.5 min-w-0">
        {step != null && (
          <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-haus-blue text-white text-xs font-semibold flex items-center justify-center">
            {step}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-semibold text-haus-blue leading-6">{title}</h3>
          {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
        </div>
      </div>
      {aside}
    </div>
  )
}

/** Estado vacío: caja punteada con arena cálida y un icono dentro de un círculo. */
export function EmptyBox({ icon: Icon, children, className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-2 text-center text-sm text-gray-500 py-8 px-6 border-2 border-dashed border-haus-sky bg-haus-cream/60 rounded-3xl rounded-bl-none ${className}`}>
      {Icon && (
        <span className="w-10 h-10 rounded-full bg-haus-sky text-haus-blue flex items-center justify-center">
          <Icon size={20} aria-hidden />
        </span>
      )}
      <div className="max-w-md">{children}</div>
    </div>
  )
}

/** Píldora informativa (conteos, etiquetas). tone: 'blue' | 'sand' | 'olive' | 'orange' */
export function Chip({ tone = 'blue', children, className = '' }) {
  const tones = {
    blue: 'bg-haus-sky text-haus-blue',
    sand: 'bg-haus-sand text-haus-blue',
    olive: 'bg-haus-olive/15 text-[#4b5636]',
    orange: 'bg-haus-orange/15 text-[#a14400]',
  }
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${tones[tone]} ${className}`}>{children}</span>
}
