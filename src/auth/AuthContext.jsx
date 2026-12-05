import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { initialLinkError, supabase } from '../utils/supabaseClient'
import { authErrorMessage, linkErrorMessage } from './authErrors'
import { cleanName, normalizeEmail } from './validation'

const AuthContext = createContext(null)

/** A dónde vuelven los enlaces de los correos: la propia web, sin hash ni parámetros. */
function redirectUrl() {
  return `${window.location.origin}${window.location.pathname}`
}

/**
 * Sesión de HauSSuite (Supabase Auth) + perfil del usuario (tabla profiles).
 *
 *   const { user, profile, isAdmin, signOut } = useAuth()
 *
 * Todo lo que modifica algo devuelve { error } con el mensaje ya en español
 * (error = null si salió bien), así los formularios solo lo muestran.
 */
export function AuthProvider({ children }) {
  // undefined = todavía leyendo la sesión guardada; null = sin sesión
  const [session, setSession] = useState(undefined)
  const [recovering, setRecovering] = useState(false)
  const [linkError, setLinkError] = useState(() => linkErrorMessage(initialLinkError))

  const [profile, setProfile] = useState(null)
  const [profileStatus, setProfileStatus] = useState('idle') // idle | loading | ready | error
  const [profileReload, setProfileReload] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession((prev) => (prev === undefined ? data.session : prev)))

    // Importante: acá solo se actualiza estado; no se llama a Supabase dentro del callback.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setRecovering(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // El perfil se carga cuando cambia el usuario (no en cada renovación del token)
  const userId = session?.user?.id ?? null
  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setProfileStatus('idle')
      return
    }

    let cancelled = false
    setProfileStatus('loading')
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data) {
          if (error) console.error('Error al cargar el perfil:', error)
          setProfile(null)
          setProfileStatus('error')
          return
        }
        setProfile(data)
        setProfileStatus('ready')
      })
    return () => {
      cancelled = true
    }
  }, [userId, profileReload])

  const signIn = useCallback(async (email, password) => {
    setLinkError('')
    const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password })
    return { error: error ? authErrorMessage(error) : null, code: error?.code ?? null }
  }, [])

  const signUp = useCallback(async ({ name, email, password }) => {
    setLinkError('')
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(email),
      password,
      options: { data: { full_name: cleanName(name) }, emailRedirectTo: redirectUrl() },
    })
    if (error) return { error: authErrorMessage(error), needsConfirmation: false }

    // Con la confirmación por correo activada, un correo ya registrado no da error
    // (Supabase no revela qué correos existen), pero llega sin identidades.
    if (data.user && data.user.identities?.length === 0) {
      return { error: authErrorMessage({ code: 'user_already_exists' }), needsConfirmation: false }
    }
    return { error: null, needsConfirmation: !data.session }
  }, [])

  const resendConfirmation = useCallback(async (email) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizeEmail(email),
      options: { emailRedirectTo: redirectUrl() },
    })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const signOut = useCallback(async () => {
    setRecovering(false)
    const { error } = await supabase.auth.signOut()
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  /** Envía el correo para crear una contraseña nueva. El enlace vuelve a la web ya con sesión de recuperación. */
  const sendPasswordReset = useCallback(async (email) => {
    setLinkError('')
    const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo: redirectUrl() })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  /** Guarda la contraseña nueva y cierra las demás sesiones abiertas de esta cuenta. */
  const saveNewPassword = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return { error: authErrorMessage(error) }
    await supabase.auth.signOut({ scope: 'others' }).catch(() => {})
    return { error: null }
  }, [])

  /** Pantalla "crear contraseña nueva" que abre el enlace del correo. */
  const completeRecovery = useCallback(
    async (password) => {
      const result = await saveNewPassword(password)
      if (!result.error) setRecovering(false)
      return result
    },
    [saveNewPassword]
  )

  const email = session?.user?.email ?? null

  /** Cambio desde "Mi cuenta": primero comprueba la contraseña actual. */
  const changePassword = useCallback(
    async ({ current, next }) => {
      if (!email) return { error: authErrorMessage({ code: 'session_expired' }) }
      const { error: checkError } = await supabase.auth.signInWithPassword({ email, password: current })
      if (checkError) {
        return {
          error:
            checkError.code === 'invalid_credentials'
              ? 'La contraseña actual no es correcta.'
              : authErrorMessage(checkError),
        }
      }
      return saveNewPassword(next)
    },
    [email, saveNewPassword]
  )

  const updateName = useCallback(
    async (name) => {
      if (!userId) return { error: authErrorMessage({ code: 'session_expired' }) }
      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: cleanName(name) })
        .eq('id', userId)
        .select()
        .single()
      if (error) {
        console.error(error)
        return { error: 'No se pudo guardar tu nombre. Inténtalo de nuevo.' }
      }
      setProfile(data)
      return { error: null }
    },
    [userId]
  )

  const value = useMemo(
    () => ({
      loading: session === undefined,
      session: session ?? null,
      user: session?.user ?? null,
      profile,
      profileStatus,
      isAdmin: profile?.role === 'admin' && profile?.is_active === true,
      recovering,
      linkError,
      clearLinkError: () => setLinkError(''),
      reloadProfile: () => setProfileReload((n) => n + 1),
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      sendPasswordReset,
      completeRecovery,
      changePassword,
      updateName,
    }),
    [
      session,
      profile,
      profileStatus,
      recovering,
      linkError,
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      sendPasswordReset,
      completeRecovery,
      changePassword,
      updateName,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
