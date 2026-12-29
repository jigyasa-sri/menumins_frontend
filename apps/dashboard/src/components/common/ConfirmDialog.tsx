import { useEffect, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Button, type ButtonVariant } from '@/components/common/Button'

/**
 * Modal asking the user to confirm something destructive. Rendered only while
 * `open`, so the caller keeps the record being acted on in its own state.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'destructive',
  isWorking = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: ButtonVariant
  isWorking?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Clicking away cancels, the same as Escape */}
      <div
        className="absolute inset-0 bg-espresso/40"
        onClick={isWorking ? undefined : onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="relative w-full max-w-[420px] rounded-2xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex flex-col gap-2">
          <span className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
            <TriangleAlert className="size-5 text-destructive" aria-hidden="true" />
          </span>
          <h2 id="confirm-dialog-title" className="text-[18px] font-bold">
            {title}
          </h2>
          {description && (
            <div className="text-[14px] text-muted-foreground">{description}</div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={isWorking}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} loading={isWorking}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
