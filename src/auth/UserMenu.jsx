import { ChevronRight } from 'lucide-react'
import Avatar from './Avatar'
import { useAuth } from './AuthContext'
import { ACCOUNT_PATH } from './routes'

/** Quién está en la sesión, al pie del menú lateral. Abre la sección "Mi cuenta". */
export default function UserMenu({ active = false }) {
  const { profile, user } = useAuth()
  const name = profile?.full_name || user?.email || ''

  return (
    <div className="shrink-0 p-2 md:mt-auto md:border-t md:border-white/10 md:p-3">
      <a
        href={`#${ACCOUNT_PATH}`}
        aria-label={`Mi cuenta: ${name}`}
        aria-current={active ? 'page' : undefined}
        className={`flex w-full items-center gap-3 rounded-full rounded-bl-none p-1 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-haus-sand md:px-2 md:py-2 ${
          active ? 'bg-haus-sand text-haus-blue' : 'text-white/90 hover:bg-white/10'
        }`}
      >
        <Avatar name={name} size={32} tone={active ? 'blue' : 'sand'} />
        <span className="hidden min-w-0 flex-1 md:block">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className={`block truncate text-xs ${active ? 'text-haus-blue/70' : 'text-haus-sky/80'}`}>Mi cuenta</span>
        </span>
        <ChevronRight size={16} aria-hidden className={`mr-1 hidden shrink-0 md:block ${active ? 'text-haus-blue/50' : 'text-white/50'}`} />
      </a>
    </div>
  )
}
