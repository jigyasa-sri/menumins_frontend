import { useLocation } from 'react-router-dom'
import { Construction } from 'lucide-react'

/**
 * The sidebar links to every page the user has permission for, but those screens
 * do not exist yet. This keeps such a link from dropping the user on a blank shell.
 */
export function NotBuiltPage() {
  const { pathname } = useLocation()

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <Construction className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-[22px] font-bold">This screen is not built yet</h1>
      <p className="text-[15px] text-muted-foreground">
        You have access to <code className="font-semibold">{pathname}</code>, but it has
        no page behind it so far.
      </p>
    </div>
  )
}
