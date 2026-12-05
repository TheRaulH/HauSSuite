import { useId, useState } from 'react'
import { Check, Circle, Eye, EyeOff } from 'lucide-react'
import { inputCls } from '../suite/ui'
import { PASSWORD_RULES } from './validation'

/** Campo con etiqueta, ayuda y error. `children` recibe los atributos de accesibilidad del input. */
export function Field({ label, error, hint, children }) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-gray-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const fieldCls = (error) => `${inputCls} ${error ? 'border-red-400! focus:ring-red-200!' : ''}`

/** Lista de requisitos de la contraseña que se van marcando mientras escribe. */
export function PasswordRules({ value }) {
  return (
    <ul className="flex flex-col gap-1 text-xs" aria-label="Requisitos de la contraseña">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(value)
        return (
          <li key={rule.id} className={`flex items-center gap-1.5 ${ok ? 'text-[#4b5636]' : 'text-gray-500'}`}>
            {ok ? <Check size={13} aria-hidden /> : <Circle size={13} aria-hidden />}
            {rule.label}
          </li>
        )
      })}
    </ul>
  )
}

/** Contraseña con botón para mostrarla/ocultarla y, opcionalmente, la lista de requisitos. */
export function PasswordField({ label, value, onChange, error, autoComplete, showRules = false, hint, autoFocus }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <Field label={label} error={error} hint={hint}>
        {(a11y) => (
          <div className="relative">
            <input
              {...a11y}
              type={visible ? 'text' : 'password'}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              autoComplete={autoComplete}
              autoFocus={autoFocus}
              className={`${fieldCls(error)} pr-11`}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={visible}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 outline-none transition-colors hover:bg-haus-sky hover:text-haus-blue focus-visible:ring-2 focus-visible:ring-haus-blue/40"
            >
              {visible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
            </button>
          </div>
        )}
      </Field>
      {showRules && <PasswordRules value={value} />}
    </div>
  )
}

/** Aviso dentro de un formulario. tone: 'error' | 'success' | 'info' */
export function Notice({ tone = 'error', children }) {
  const tones = {
    error: 'bg-red-50 border-red-200 text-red-700',
    success: 'bg-haus-olive/15 border-haus-olive/40 text-[#3d4a2a]',
    info: 'bg-haus-sky/60 border-haus-sky text-haus-blue',
  }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl rounded-bl-none border px-4 py-2.5 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  )
}

export function Spinner({ className = '' }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  )
}
