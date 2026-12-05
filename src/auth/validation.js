/** Reglas de validación de cuentas. Un solo lugar: login, registro, recuperación y "Mi cuenta" las comparten. */

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72 // límite real de bcrypt, que es lo que usa Supabase
export const NAME_MIN = 2
export const NAME_MAX = 80

export const PASSWORD_RULES = [
  { id: 'length', label: `Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres`, test: (p) => p.length >= PASSWORD_MIN && p.length <= PASSWORD_MAX },
  { id: 'letter', label: 'Al menos una letra', test: (p) => /\p{L}/u.test(p) },
  { id: 'number', label: 'Al menos un número', test: (p) => /\d/.test(p) },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function normalizeEmail(value) {
  return value.trim().toLowerCase()
}

export function validateEmail(value) {
  const email = normalizeEmail(value)
  if (!email) return 'Escribe tu correo.'
  if (!EMAIL_RE.test(email)) return 'Ese correo no parece válido.'
  return null
}

export function validateName(value) {
  const name = value.trim().replace(/\s+/g, ' ')
  if (!name) return 'Escribe tu nombre.'
  if (name.length < NAME_MIN) return 'El nombre es demasiado corto.'
  if (name.length > NAME_MAX) return `Máximo ${NAME_MAX} caracteres.`
  return null
}

/** Devuelve el primer requisito que no se cumple, o null si la contraseña es válida. */
export function validatePassword(value) {
  if (!value) return 'Escribe una contraseña.'
  const failed = PASSWORD_RULES.find((rule) => !rule.test(value))
  return failed ? `La contraseña necesita: ${failed.label.toLowerCase()}.` : null
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Repite la contraseña.'
  if (password !== confirm) return 'Las contraseñas no coinciden.'
  return null
}

/** Quita espacios sobrantes (dobles, a los lados) del nombre antes de guardarlo. */
export function cleanName(value) {
  return value.trim().replace(/\s+/g, ' ')
}
