import { btnPrimary, btnSecondary } from '../suite/ui'
import Wordmark from '../suite/Wordmark'
import { useAuth } from './AuthContext'
import AuthLayout from './AuthLayout'
import AuthPage from './AuthPage'
import { Spinner } from './ui'
import UpdatePasswordPage from './UpdatePasswordPage'

function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-haus-cream text-haus-blue">
      <Wordmark className="text-4xl" />
      <p className="inline-flex items-center gap-2 text-sm text-gray-500" role="status">
        <Spinner /> Cargando…
      </p>
    </div>
  )
}

/**
 * Puerta de HauSSuite: solo deja pasar a la suite a quien tiene sesión y cuenta activa.
 * Todo lo que se monte dentro (catálogo, equipo, herramientas) carga recién con la sesión abierta.
 */
export default function AuthGate({ children }) {
  const { loading, session, recovering, profile, profileStatus, signOut, reloadProfile } = useAuth()

  if (loading) return <Splash />
  if (session && recovering) return <UpdatePasswordPage />
  if (!session) return <AuthPage />

  if (profileStatus === 'idle' || profileStatus === 'loading') return <Splash />

  if (profileStatus === 'error') {
    return (
      <AuthLayout title="No pudimos cargar tu perfil" subtitle="Puede ser un problema de conexión o que falte ejecutar el script de usuarios en Supabase.">
        <div className="flex flex-col gap-3">
          <button type="button" onClick={reloadProfile} className={btnPrimary}>
            Reintentar
          </button>
          <button type="button" onClick={signOut} className={btnSecondary}>
            Cerrar sesión
          </button>
        </div>
      </AuthLayout>
    )
  }

  if (!profile?.is_active) {
    return (
      <AuthLayout title="Tu cuenta está desactivada" subtitle="Habla con un administrador de HauSSuite si crees que es un error.">
        <button type="button" onClick={signOut} className={btnSecondary}>
          Cerrar sesión
        </button>
      </AuthLayout>
    )
  }

  return children
}
