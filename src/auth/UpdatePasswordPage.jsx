import { useState } from 'react'
import { btnPrimary, btnSecondary } from '../suite/ui'
import { useAuth } from './AuthContext'
import AuthLayout from './AuthLayout'
import { Notice, PasswordField, Spinner } from './ui'
import { validateConfirm, validatePassword } from './validation'

/** Se abre al entrar desde el enlace "recuperar contraseña" del correo. */
export default function UpdatePasswordPage() {
  const { user, completeRecovery, signOut } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    const next = { password: validatePassword(password), confirm: validateConfirm(password, confirm) }
    setErrors(next)
    if (next.password || next.confirm) return

    setBusy(true)
    const { error } = await completeRecovery(password)
    setBusy(false)
    if (error) setFormError(error)
    // Si salió bien, AuthGate deja pasar a la suite con la sesión ya abierta.
  }

  return (
    <AuthLayout
      title="Crea tu contraseña nueva"
      subtitle={user?.email ? `Para la cuenta ${user.email}` : 'Elige una contraseña que no uses en otros sitios.'}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Notice>{formError}</Notice>}

        <PasswordField
          label="Contraseña nueva"
          value={password}
          onChange={(v) => {
            setPassword(v)
            setErrors((prev) => ({ ...prev, password: undefined }))
          }}
          error={errors.password}
          autoComplete="new-password"
          showRules
          autoFocus
        />
        <PasswordField
          label="Repite la contraseña"
          value={confirm}
          onChange={(v) => {
            setConfirm(v)
            setErrors((prev) => ({ ...prev, confirm: undefined }))
          }}
          error={errors.confirm}
          autoComplete="new-password"
        />

        <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-2.5`}>
          {busy && <Spinner />}
          {busy ? 'Guardando…' : 'Guardar contraseña'}
        </button>
        <button type="button" onClick={signOut} className={btnSecondary}>
          Cancelar
        </button>
      </form>
    </AuthLayout>
  )
}
