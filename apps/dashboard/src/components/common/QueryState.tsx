import type { ReactNode } from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/components/common/Button'

/** Centred spinner for a card or panel that is still loading. */
export function LoadingBlock({
  label = 'Loading…',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground',
        className,
      )}
    >
      <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      <p className="text-[14px]">{label}</p>
    </div>
  )
}

/** A failed request, with a retry when the caller can run it again. */
export function ErrorBlock({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-16 text-center',
        className,
      )}
    >
      <TriangleAlert className="size-7 text-destructive" aria-hidden="true" />
      <p className="max-w-[420px] text-[15px] text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

/** Nothing to show: no records at all, or none left after a search. */
export function EmptyBlock({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 py-16 text-center',
        className,
      )}
    >
      {icon && <div className="text-muted-foreground">{icon}</div>}
      <p className="text-[16px] font-semibold">{title}</p>
      {description && (
        <p className="max-w-[420px] text-[14px] text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Banner for an error that belongs next to the content, e.g. a failed save. */
export function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-[10px] border border-destructive/30 bg-destructive/10 px-4 py-3 text-[14px] text-destructive"
    >
      {message}
    </p>
  )
}
