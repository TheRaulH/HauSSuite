import imagotipoRaw from '../assets/brand/Imagotipo.svg?raw'
import { colorizeSvg, svgDataUrl } from '../modules/brand-kit/svgTools'
import Wordmark from '../suite/Wordmark'

// Imagotipo oficial en su versión cromática "blanco sobre azul" (sin redibujarlo ni alterarlo)
const LOGO_WHITE = svgDataUrl(colorizeSvg(imagotipoRaw, '#FFFFFF'))

/**
 * Marco de las pantallas de acceso (login, registro, recuperar contraseña…).
 * Modo Experto: azul de base, arena y blanco cálido de apoyo; formas del isotipo
 * (círculo y rectángulo con tres esquinas redondeadas y una recta).
 */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative flex flex-col justify-between gap-8 overflow-hidden bg-haus-blue px-8 py-8 text-white md:min-h-screen md:py-14">
        <span aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5" />
        <span aria-hidden className="absolute -bottom-24 -left-12 hidden h-44 w-72 rounded-[3rem] rounded-bl-none bg-haus-sand/10 md:block" />

        <img src={LOGO_WHITE} alt="Hauscenter" className="relative h-auto w-32 md:w-52" />

        <div className="relative hidden flex-col gap-3 md:flex">
          <Wordmark onDark className="text-4xl" />
          <p className="max-w-sm text-haus-sky">
            Las herramientas de diseño del equipo de{' '}
            {/* KG The Fighter: solo acento, una palabra clave */}
            <span className="font-kg text-2xl text-haus-sand">marketing</span> de Hauscenter.
          </p>
        </div>
      </aside>

      <main className="flex items-center justify-center bg-haus-cream px-5 py-10">
        <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl rounded-bl-none border border-haus-sky bg-white p-7 shadow-sm md:p-8">
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-haus-blue">{title}</h1>
            {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
          </header>
          {children}
        </div>
      </main>
    </div>
  )
}
