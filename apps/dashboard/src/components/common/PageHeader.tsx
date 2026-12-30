import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export type BackLink = {
  to: string
  label: string
}

/**
 * Title block every screen starts with: the "back" arrow and the title on the
 * left, the screen's actions pushed to the right. The back link names where it
 * goes for screen readers, so it costs no room of its own.
 */
export function PageHeader({
  title,
  description,
  backTo,
  children,
}: {
  title: string
  description?: string
  backTo?: BackLink
  /** Actions shown on the right, e.g. a create button. */
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {backTo && (
          <Link
            to={backTo.to}
            aria-label={backTo.label}
            title={backTo.label}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-input bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="text-[24px] leading-tight font-bold">{title}</h1>
          {description && (
            <p className="text-[14px] text-muted-foreground">{description}</p>
          )}
        </div>
      </div>

      {children && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  )
}
