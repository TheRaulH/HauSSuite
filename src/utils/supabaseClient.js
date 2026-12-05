import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Si el enlace del correo (confirmar cuenta / recuperar contraseña) venció o ya
 * se usó, Supabase vuelve a la web con error_code/error_description en la URL.
 * Se lee ANTES de crear el cliente y se limpia de la barra de direcciones;
 * el login lo muestra como aviso.
 */
function takeLinkError() {
  try {
    const url = new URL(window.location.href)
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
    const keys = ['error', 'error_code', 'error_description']
    const read = (key) => url.searchParams.get(key) ?? hash.get(key)

    const found = { code: read('error_code'), description: read('error_description'), error: read('error') }
    if (!found.code && !found.description && !found.error) return null

    keys.forEach((key) => url.searchParams.delete(key))
    // Si el error venía en el hash, ese hash no era una ruta de la suite
    if (keys.some((key) => hash.has(key))) url.hash = ''
    window.history.replaceState(window.history.state, '', url.toString())
    return found
  } catch {
    return null
  }
}

export const initialLinkError = takeLinkError()

/**
 * PKCE: los enlaces del correo regresan como ?code=… (no como #access_token=…),
 * así no chocan con el router por hash de la suite (#/calendario…).
 * La sesión se guarda en el navegador y se renueva sola.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
