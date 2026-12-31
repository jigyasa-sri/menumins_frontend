import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Search } from 'lucide-react'
import { cn } from 'cn'
import { useAuthStore } from '@/store/auth.store'
import { ScopeSwitcher } from './ScopeSwitcher'

/** "Jigyasa Srivastava" -> "JS", for the avatar. */
function initialsOf(fullName: string) {
  const letters = fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
  return (letters[0] ?? '') + (letters.at(-1) ?? '')
}

export function Header() {
  const user = useAuthStore((state) => state.user)
  const current = useAuthStore((state) => state.current)
  const businesses = useAuthStore((state) => state.businesses)
  const signOut = useAuthStore((state) => state.signOut)
  const navigate = useNavigate()

  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  if (!user) return null

  const business = businesses.find(
    (item) => item.business_id === current?.business_id,
  )
  const roles = business?.roles.map((role) => role.role_name).join(', ')

  function handleSignOut() {
    setMenuOpen(false)
    // Leaving first means the route guard never sees the half-torn-down session
    // and tries to reload it; signOut clears state and never throws.
    navigate('/login', { replace: true })
    void signOut()
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-5">
      <ScopeSwitcher />

      <div className="relative hidden min-w-0 grow md:block md:max-w-[420px]">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          aria-label="Search"
          placeholder="Search anything..."
          className="h-10 w-full rounded-xl border border-input bg-card pr-3.5 pl-10 text-[14px] placeholder:text-muted-foreground"
        />
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label="Notifications"
          className="flex size-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <Bell className="size-5" aria-hidden="true" />
        </button>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex h-10 items-center gap-2 rounded-xl pr-2 pl-1 transition-colors hover:bg-muted"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-caramel text-[13px] font-bold text-espresso uppercase">
              {initialsOf(user.full_name)}
            </span>
            <span className="hidden text-[14px] font-semibold lg:inline">
              {user.full_name}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn('size-4 transition-transform', menuOpen && 'rotate-180')}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-20 mt-2 w-[260px] overflow-hidden rounded-xl border border-border bg-popover shadow-lg"
            >
              <div className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
                <strong className="truncate text-[15px] font-semibold">
                  {user.full_name}
                </strong>
                {user.email && (
                  <span className="truncate text-[13px] text-muted-foreground">
                    {user.email}
                  </span>
                )}
              </div>

              {business && (
                <div className="flex flex-col gap-0.5 border-b border-border px-4 py-3">
                  <span className="truncate text-[14px] font-semibold">
                    {business.business_name}
                  </span>
                  {roles && (
                    <span className="truncate text-[13px] text-muted-foreground">
                      {roles}
                    </span>
                  )}
                </div>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className="flex h-11 w-full items-center gap-2.5 px-4 text-left text-[14px] font-semibold text-destructive transition-colors hover:bg-muted"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
