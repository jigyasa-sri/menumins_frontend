import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export type BackLink = {
  to: string
  label: string
}

/**
 * Title block every screen starts with: an optional "back" link, the title and a
 * one-line description, with the screen's actions pushed to the right.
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
    <div className="flex flex-col gap-3">
      {backTo && (
        <Link
          to={backTo.to}
          className="inline-flex w-fit items-center gap-1.5 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backTo.label}
        </Link>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-[26px] font-bold">{title}</h1>
          {description && (
            <p className="text-[15px] text-muted-foreground">{description}</p>
          )}
        </div>
        {children && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
    </div>
  )
}
