import { useState } from 'react'
import { LogOut } from 'lucide-react'
import MyTasksCard from '../modules/calendar/components/MyTasksCard'
import PageHeader from '../suite/PageHeader'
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

/**
 * Sección "Mi cuenta" (#/cuenta): quién eres en HauSSuite, tus tareas, tu nombre y tu contraseña.
 * Los datos de la persona viven en profiles; las tareas vienen del calendario de contenidos.
 */
export default function AccountPage() {
  const { profile, user, isAdmin, signOut } = useAuth()
  const name = profile?.full_name || user?.email || ''
  const since = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })
    : null

  return (
    <>
      <PageHeader title="Mi cuenta" description="Tu perfil, tus tareas y tu contraseña" />

      <div className="mx-auto grid max-w-5xl items-start gap-5 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <Card>
            <div className="flex flex-col items-center gap-3 text-center">
              <Avatar name={name} size={88} tone="blue" />
              <div className="min-w-0 max-w-full">
                <h2 className="truncate text-lg font-semibold text-haus-blue">{name}</h2>
                <p className="truncate text-sm text-gray-500">{user?.email}</p>
              </div>
              <Chip tone={isAdmin ? 'orange' : 'blue'}>{isAdmin ? 'Administrador' : 'Miembro del equipo'}</Chip>
              {since && <p className="text-xs text-gray-500">En HauSSuite desde {since}</p>}
            </div>
            <button type="button" onClick={signOut} className={`${btnSecondary} w-full`}>
              <LogOut size={15} aria-hidden />
              Cerrar sesión
            </button>
          </Card>

          <MyTasksCard />
        </div>

        <div className="flex flex-col gap-5">
          <ProfileCard />
          <PasswordCard />
        </div>
      </div>
    </>
  )
}
