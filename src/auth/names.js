/** "María Fernanda Rojas" → "MR". Siempre devuelve algo para pintar en el círculo. */
export function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/** "María Fernanda Rojas" → "María" */
export function firstName(name = '') {
  return name.trim().split(/\s+/)[0] || ''
}
