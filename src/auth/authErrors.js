/** Traduce los errores de Supabase Auth a mensajes claros en español. */
export function authErrorMessage(error) {
  if (!error) return ''

  const code = error.code ?? ''
  const message = (error.message ?? '').toLowerCase()

  switch (code) {
    case 'invalid_credentials':
      return 'Correo o contraseña incorrectos.'
    case 'email_not_confirmed':
      return 'Todavía no confirmaste tu correo. Revisa tu bandeja de entrada (y el spam).'
    case 'user_already_exists':
    case 'email_exists':
      return 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.'
    case 'weak_password':
      return 'La contraseña es muy débil. Usa una más larga y combina letras y números.'
    case 'same_password':
      return 'La contraseña nueva tiene que ser distinta a la actual.'
    case 'signup_disabled':
      return 'El registro está desactivado. Pide a un administrador que te cree la cuenta.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.'
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Ese correo no es válido.'
    case 'user_banned':
      return 'Esta cuenta está suspendida.'
    case 'otp_expired':
      return 'El enlace venció o ya se usó. Pide uno nuevo.'
    case 'session_expired':
    case 'session_not_found':
    case 'refresh_token_not_found':
    case 'reauthentication_needed':
      return 'Tu sesión venció. Vuelve a iniciar sesión.'
    default:
  }

  // El trigger de registro rechaza correos fuera de los dominios permitidos
  if (message.includes('database error saving new user') || message.includes('registro no permitido')) {
    return 'Este correo no está autorizado para registrarse en HauSSuite.'
  }
  if (error.name === 'AuthRetryableFetchError' || message.includes('failed to fetch') || message.includes('network')) {
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'
  }

  console.error('Error de autenticación sin traducir:', error)
  return 'No se pudo completar la acción. Inténtalo de nuevo.'
}

/** Mensaje para el error que Supabase deja en la URL cuando un enlace del correo falla. */
export function linkErrorMessage(linkError) {
  if (!linkError) return ''
  if (linkError.code === 'otp_expired') {
    return 'El enlace del correo venció o ya se usó. Pide uno nuevo desde aquí.'
  }
  return 'No pudimos validar el enlace del correo. Pide uno nuevo desde aquí.'
}
