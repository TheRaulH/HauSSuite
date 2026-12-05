import { useEffect, useState } from 'react'
import { AuthProvider } from './auth/AuthContext'
import AccountPage from './auth/AccountPage'
import AuthGate from './auth/AuthGate'
import { ACCOUNT_PATH } from './auth/routes'
import { TeamProvider } from './auth/TeamContext'
import { CatalogProvider } from './suite/CatalogContext'
import { useHashRoute } from './suite/useHashRoute'
import { TOOLS } from './suite/tools'
import { isToolPath } from './suite/matchTool'
import Sidebar from './suite/Sidebar'
import HomePage from './suite/HomePage'

/**
 * Carcasa de HauSSuite: menú lateral + la herramienta activa.
 * Las herramientas ya visitadas se mantienen montadas (ocultas) para no
 * perder su estado al cambiar de una a otra.
 */
function Suite() {
  const path = useHashRoute()
  const active = TOOLS.find((t) => isToolPath(t, path)) ?? null
  const isAccount = path === ACCOUNT_PATH

  const [visited, setVisited] = useState(() => new Set(active ? [active.id] : []))
  if (active && !visited.has(active.id)) {
    setVisited(new Set(visited).add(active.id))
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <CatalogProvider>
      <div className="min-h-screen bg-gray-50 md:flex">
        <Sidebar tools={TOOLS} activePath={path} />

        <main className="flex-1 min-w-0">
          {isAccount && <AccountPage />}
          {!active && !isAccount && <HomePage tools={TOOLS} />}

          {TOOLS.filter((t) => visited.has(t.id)).map(({ id, Component }) => (
            <div key={id} hidden={active?.id !== id}>
              <Component />
            </div>
          ))}
        </main>
      </div>
    </CatalogProvider>
  )
}

/**
 * Todo HauSSuite va detrás del login: sin sesión se muestra la pantalla de acceso
 * y la suite (con su catálogo y su equipo) ni siquiera se monta.
 */
function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <TeamProvider>
          <Suite />
        </TeamProvider>
      </AuthGate>
    </AuthProvider>
  )
}

export default App
