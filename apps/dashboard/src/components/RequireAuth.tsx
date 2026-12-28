import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuthStore } from '@/store/auth.store'

export function RequireAuth() {
  const user = useAuthStore((state) => state.user)
  const status = useAuthStore((state) => state.status)
  const loadSession = useAuthStore((state) => state.loadSession)
  const [loadFailed, setLoadFailed] = useState(false)

  // A new tab has no cached details but may still hold a valid cookie session, so
  // ask the API once before deciding the user is not logged in. `expired` is not
  // worth another round trip: the API has already turned this session down.
  const shouldLoad = !user && status === 'idle'

  useEffect(() => {
    if (!shouldLoad) return
    loadSession().catch(() => setLoadFailed(true))
  }, [shouldLoad, loadSession])

  if (user) return <Outlet />
  if (status === 'expired' || loadFailed) return <Navigate to="/login" replace />

  return (
    <div className="flex h-dvh items-center justify-center bg-background text-muted-foreground">
      <Loader2 className="size-7 animate-spin" aria-label="Loading your session" />
    </div>
  )
}
