import { useEffect, useState } from 'react'
import { LogOut, X } from 'lucide-react'
import { Card, Chip, StepHeading, btnPrimary, btnSecondary } from '../suite/ui'
import Avatar from './Avatar'
import { useAuth } from './AuthContext'
import { Field, Notice, PasswordField, Spinner, fieldCls } from './ui'
import { validateConfirm, validateName, validatePassword } from './validation'

function ProfileCard() {
  const { profile, user, updateName } = useAuth()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const unchanged = name.trim().replace(/\s+/g, ' ') === (profile?.full_name ?? '')

  async function handleSubmit(e) {
    e.preventDefault()
    setSaved(false)
    const nameError = validateName(name)
    setError(nameError ?? '')
    if (nameError) return

    setBusy(true)
    const result = await updateName(name)
    setBusy(false)
    if (result.error) setError(result.error)
    else setSaved(true)
  }

  return (
    <Card as="form" onSubmit={handleSubmit} noValidate>
      <StepHeading title="Tus datos" />

      <Field label="Correo">
        {(a11y) => <input {...a11y} value={user?.email ?? ''} readOnly disabled className={`${fieldCls()} bg-gray-50 text-gray-500`} />}
      </Field>

      <Field label="Nombre" error={error} hint="Así te ve el equipo en las tareas que tomes.">
        {(a11y) => (
          <input
            {...a11y}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setSaved(false)
              setError('')
            }}
            maxLength={80}
            autoComplete="name"
            className={fieldCls(error)}
          />
        )}
      </Field>

      {saved && <Notice tone="success">Nombre actualizado.</Notice>}

      <div className="flex justify-end">
        <button type="submit" disabled={busy || unchanged} className={btnPrimary}>
          {busy && <Spinner />}
          Guardar nombre
        </button>
      </div>
    </Card>
  )
}

function PasswordCard() {
  const { changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const touch = (setter, field) => (value) => {
    setter(value)
    setSaved(false)
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSaved(false)

    const nextErrors = {
      current: current ? null : 'Escribe tu contraseña actual.',
      next: validatePassword(next) ?? (next === current ? 'La contraseña nueva tiene que ser distinta a la actual.' : null),
      confirm: validateConfirm(next, confirm),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setBusy(true)
    const { error } = await changePassword({ current, next })
    setBusy(false)
    if (error) return setFormError(error)

    setCurrent('')
    setNext('')
    setConfirm('')
    setSaved(true)
  }

  return (
    <Card as="form" onSubmit={handleSubmit} noValidate>
      <StepHeading title="Cambiar contraseña" hint="Al cambiarla se cierra tu sesión en los demás dispositivos." />

      {formError && <Notice>{formError}</Notice>}
      {saved && <Notice tone="success">Contraseña actualizada.</Notice>}

      <PasswordField
        label="Contraseña actual"
        value={current}
        onChange={touch(setCurrent, 'current')}
        error={errors.current}
        autoComplete="current-password"
      />
      <PasswordField
        label="Contraseña nueva"
        value={next}
        onChange={touch(setNext, 'next')}
        error={errors.next}
        autoComplete="new-password"
        showRules
      />
      <PasswordField
        label="Repite la contraseña nueva"
        value={confirm}
        onChange={touch(setConfirm, 'confirm')}
        error={errors.confirm}
        autoComplete="new-password"
      />

      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Spinner />}
          Cambiar contraseña
        </button>
      </div>
    </Card>
  )
}

/** "Mi cuenta": nombre, contraseña y cerrar sesión. Se abre desde el menú lateral. */
export default function AccountModal({ onClose }) {
  const { profile, isAdmin, signOut } = useAuth()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-haus-blue/40" onClick={onClose} aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mi cuenta"
        className="relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl rounded-bl-none bg-haus-cream shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-haus-sky bg-white px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={profile?.full_name} size={40} tone="blue" />
            <div className="min-w-0">
              <h2 className="truncate font-semibold text-haus-blue">{profile?.full_name || 'Mi cuenta'}</h2>
              <Chip tone={isAdmin ? 'orange' : 'blue'} className="mt-0.5">
                {isAdmin ? 'Administrador' : 'Miembro del equipo'}
              </Chip>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-haus-sky"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          <ProfileCard />
          <PasswordCard />
        </div>

        <footer className="flex justify-end border-t border-haus-sky bg-white px-5 py-3">
          <button type="button" onClick={signOut} className={btnSecondary}>
            <LogOut size={15} aria-hidden />
            Cerrar sesión
          </button>
        </footer>
      </div>
    </div>
  )
}
