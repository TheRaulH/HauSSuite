import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { btnPrimary, btnSecondary } from '../suite/ui'
import { useAuth } from './AuthContext'
import AuthLayout from './AuthLayout'
import { Field, Notice, PasswordField, Spinner, fieldCls } from './ui'
import { normalizeEmail, validateConfirm, validateEmail, validateName, validatePassword } from './validation'

// El registro abierto se puede apagar con VITE_ALLOW_SIGNUP=false (ver .env_example)
const ALLOW_SIGNUP = import.meta.env.VITE_ALLOW_SIGNUP !== 'false'

const linkBtn =
  'text-sm font-medium text-haus-blue underline-offset-2 hover:underline outline-none focus-visible:ring-2 focus-visible:ring-haus-blue/40 rounded'

function SubmitButton({ busy, children }) {
  return (
    <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-2.5`}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}

/** Quita el error de un campo en cuanto la persona vuelve a escribir en él. */
function useFormErrors() {
  const [errors, setErrors] = useState({})
  return {
    errors,
    setErrors,
    clear: (field) => setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev)),
  }
}

function LoginForm({ email, setEmail, goTo }) {
  const { signIn, resendConfirmation } = useAuth()
  const [password, setPassword] = useState('')
  const { errors, setErrors, clear } = useFormErrors()
  const [formError, setFormError] = useState('')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setInfo('')
    setUnconfirmed(false)

    const next = { email: validateEmail(email), password: password ? null : 'Escribe tu contraseña.' }
    setErrors(next)
    if (next.email || next.password) return

    setBusy(true)
    const { error, code } = await signIn(email, password)
    setBusy(false)
    if (error) {
      setFormError(error)
      setUnconfirmed(code === 'email_not_confirmed')
      setPassword('')
    }
  }

  async function handleResend() {
    setBusy(true)
    const { error } = await resendConfirmation(email)
    setBusy(false)
    if (error) setFormError(error)
    else {
      setFormError('')
      setUnconfirmed(false)
      setInfo('Listo, te enviamos otro correo de confirmación.')
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && <Notice>{formError}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}
      {unconfirmed && (
        <button type="button" onClick={handleResend} disabled={busy} className={`${linkBtn} self-start`}>
          Reenviar correo de confirmación
        </button>
      )}

      <Field label="Correo" error={errors.email}>
        {(a11y) => (
          <input
            {...a11y}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clear('email')
            }}
            autoComplete="username"
            autoFocus
            className={fieldCls(errors.email)}
            placeholder="tu.nombre@correo.com"
          />
        )}
      </Field>

      <PasswordField
        label="Contraseña"
        value={password}
        onChange={(v) => {
          setPassword(v)
          clear('password')
        }}
        error={errors.password}
        autoComplete="current-password"
      />

      <button type="button" onClick={() => goTo('forgot')} className={`${linkBtn} self-end -mt-2`}>
        ¿Olvidaste tu contraseña?
      </button>

      <SubmitButton busy={busy}>{busy ? 'Entrando…' : 'Iniciar sesión'}</SubmitButton>

      {ALLOW_SIGNUP && (
        <p className="text-center text-sm text-gray-600">
          ¿Primera vez aquí?{' '}
          <button type="button" onClick={() => goTo('signup')} className={linkBtn}>
            Crear cuenta
          </button>
        </p>
      )}
    </form>
  )
}

function SignupForm({ email, setEmail, goTo }) {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const { errors, setErrors, clear } = useFormErrors()
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    const next = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) return

    setBusy(true)
    const { error, needsConfirmation } = await signUp({ name, email, password })
    setBusy(false)
    if (error) return setFormError(error)
    if (needsConfirmation) setSentTo(normalizeEmail(email))
    // Sin confirmación por correo la sesión ya quedó abierta: AuthGate muestra la suite.
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="success">
          Cuenta creada. Te enviamos un correo a <strong>{sentTo}</strong> para confirmarla. Ábrelo y vuelve aquí a
          iniciar sesión.
        </Notice>
        <button type="button" onClick={() => goTo('login')} className={btnSecondary}>
          Ir a iniciar sesión
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && <Notice>{formError}</Notice>}

      <Field label="Nombre completo" error={errors.name} hint="Así te verá el equipo, por ejemplo en las tareas que tomes.">
        {(a11y) => (
          <input
            {...a11y}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              clear('name')
            }}
            autoComplete="name"
            autoFocus
            maxLength={80}
            className={fieldCls(errors.name)}
          />
        )}
      </Field>

      <Field label="Correo" error={errors.email}>
        {(a11y) => (
          <input
            {...a11y}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clear('email')
            }}
            autoComplete="email"
            className={fieldCls(errors.email)}
          />
        )}
      </Field>

      <PasswordField
        label="Contraseña"
        value={password}
        onChange={(v) => {
          setPassword(v)
          clear('password')
        }}
        error={errors.password}
        autoComplete="new-password"
        showRules
      />

      <PasswordField
        label="Repite la contraseña"
        value={confirm}
        onChange={(v) => {
          setConfirm(v)
          clear('confirm')
        }}
        error={errors.confirm}
        autoComplete="new-password"
      />

      <SubmitButton busy={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta'}</SubmitButton>

      <p className="text-center text-sm text-gray-600">
        ¿Ya tienes cuenta?{' '}
        <button type="button" onClick={() => goTo('login')} className={linkBtn}>
          Inicia sesión
        </button>
      </p>
    </form>
  )
}

function ForgotForm({ email, setEmail, goTo }) {
  const { sendPasswordReset } = useAuth()
  const { errors, setErrors, clear } = useFormErrors()
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    const emailError = validateEmail(email)
    setErrors({ email: emailError })
    if (emailError) return

    setBusy(true)
    const { error } = await sendPasswordReset(email)
    setBusy(false)
    if (error) setFormError(error)
    else setSent(true)
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        {/* Mismo mensaje exista o no la cuenta: no se revela qué correos están registrados */}
        <Notice tone="success">
          Si <strong>{normalizeEmail(email)}</strong> tiene una cuenta, te enviamos un enlace para crear una contraseña
          nueva. Ábrelo en este mismo navegador.
        </Notice>
        <button type="button" onClick={() => goTo('login')} className={btnSecondary}>
          Volver a iniciar sesión
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && <Notice>{formError}</Notice>}

      <Field label="Correo de tu cuenta" error={errors.email}>
        {(a11y) => (
          <input
            {...a11y}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clear('email')
            }}
            autoComplete="email"
            autoFocus
            className={fieldCls(errors.email)}
          />
        )}
      </Field>

      <SubmitButton busy={busy}>{busy ? 'Enviando…' : 'Enviarme el enlace'}</SubmitButton>

      <button type="button" onClick={() => goTo('login')} className={`${linkBtn} inline-flex items-center gap-1 self-center`}>
        <ArrowLeft size={14} aria-hidden />
        Volver
      </button>
    </form>
  )
}

const COPY = {
  login: { title: 'Inicia sesión', subtitle: 'Entra con tu cuenta del equipo.' },
  signup: { title: 'Crea tu cuenta', subtitle: 'Para que el equipo sepa quién hace cada cosa.' },
  forgot: { title: 'Recupera tu contraseña', subtitle: 'Te enviamos un enlace al correo para crear una nueva.' },
}

/** Pantalla de acceso: iniciar sesión, crear cuenta o recuperar la contraseña. */
export default function AuthPage() {
  const { linkError, clearLinkError } = useAuth()
  // Si el enlace del correo falló, se abre directo en "recuperar" para pedir otro
  const [mode, setMode] = useState(() => (linkError ? 'forgot' : 'login'))
  const [email, setEmail] = useState('')

  function goTo(next) {
    clearLinkError()
    setMode(next)
  }

  const copy = COPY[mode]
  const shared = { email, setEmail, goTo }

  return (
    <AuthLayout title={copy.title} subtitle={copy.subtitle}>
      {linkError && <Notice>{linkError}</Notice>}
      {mode === 'login' && <LoginForm {...shared} />}
      {mode === 'signup' && ALLOW_SIGNUP && <SignupForm {...shared} />}
      {mode === 'forgot' && <ForgotForm {...shared} />}
    </AuthLayout>
  )
}
