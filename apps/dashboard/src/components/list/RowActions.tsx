import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from 'cn'

export type RowAction = {
  /** Used as the tooltip and the accessible name, so keep it a verb: "Edit role". */
  label: string
  icon: LucideIcon
  /** A link action; use onClick instead for one that stays on the page. */
  to?: string
  onClick?: () => void
  variant?: 'default' | 'destructive'
  disabled?: boolean
  /** Left out entirely, e.g. when the user lacks the permission for it. */
  hidden?: boolean
}

const buttonClass =
  'inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40'

const variantClass = {
  default: 'text-muted-foreground hover:text-foreground',
  destructive: 'text-destructive hover:bg-destructive/10',
}

/** Icon buttons for one table row, for ListLayout's `rowActions`. */
export function RowActions({ actions }: { actions: RowAction[] }) {
  const visible = actions.filter((action) => !action.hidden)
  if (visible.length === 0) return null

  return (
    <div className="flex items-center justify-end gap-1">
      {visible.map(({ label, icon: Icon, to, onClick, variant, disabled }) => {
        const className = cn(buttonClass, variantClass[variant ?? 'default'])
        const content = <Icon className="size-4" aria-hidden="true" />

        return to && !disabled ? (
          <Link key={label} to={to} title={label} aria-label={label} className={className}>
            {content}
          </Link>
        ) : (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={className}
          >
            {content}
          </button>
        )
      })}
    </div>
  )
}
