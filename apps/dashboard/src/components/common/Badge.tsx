import type { ReactNode } from 'react'
import { cn } from 'cn'

export type BadgeVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'accent'
  | 'destructive'

const variantClass: Record<BadgeVariant, string> = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-success text-success-foreground',
  warning: 'bg-warning text-warning-foreground',
  accent: 'bg-accent text-accent-foreground',
  destructive: 'bg-destructive/10 text-destructive',
}

/** Small pill for statuses and counts. */
export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: BadgeVariant
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap',
        variantClass[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
