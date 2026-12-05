import { initialsOf } from './names'

const TONES = {
  blue: 'bg-haus-blue text-white',
  sand: 'bg-haus-sand text-haus-blue',
  sky: 'bg-haus-sky text-haus-blue',
}

/** Círculo con las iniciales de la persona (forma base del isotipo). */
export default function Avatar({ name, size = 28, tone = 'sand', className = '' }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.4)) }}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold leading-none ${TONES[tone]} ${className}`}
    >
      {initialsOf(name)}
    </span>
  )
}
