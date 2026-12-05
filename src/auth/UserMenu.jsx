import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Avatar from './Avatar'
import { useAuth } from './AuthContext'
import AccountModal from './AccountModal'

/** Quién está en la sesión, al pie del menú lateral. Abre "Mi cuenta". */
export default function UserMenu() {
  const { profile, user } = useAuth()
  const [open, setOpen] = useState(false)
  const name = profile?.full_name || user?.email || ''

  return (
    <div className="shrink-0 p-2 md:mt-auto md:border-t md:border-white/10 md:p-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Mi cuenta: ${name}`}
        className="flex w-full items-center gap-3 rounded-full rounded-bl-none p-1 text-left text-white/90 outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-haus-sand md:px-2 md:py-2"
      >
        <Avatar name={name} size={32} tone="sand" />
        <span className="hidden min-w-0 flex-1 md:block">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className="block truncate text-xs text-haus-sky/80">Mi cuenta</span>
        </span>
        <ChevronRight size={16} aria-hidden className="mr-1 hidden shrink-0 text-white/50 md:block" />
      </button>

      {open && <AccountModal onClose={() => setOpen(false)} />}
    </div>
  )
}
