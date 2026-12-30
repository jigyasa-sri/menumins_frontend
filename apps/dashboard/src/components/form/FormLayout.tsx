import type { FormEvent, ReactNode } from 'react'
import { cn } from 'cn'
import { Button, ButtonLink } from '@/components/common/Button'
import { PageHeader, type BackLink } from '@/components/common/PageHeader'
import {
  ErrorBanner,
  ErrorBlock,
  LoadingBlock,
} from '@/components/common/QueryState'

export type FormLayoutProps = {
  title: string
  description?: string
  backTo?: BackLink

  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  /** The fields; group them with FormSection / FormGrid. */
  children: ReactNode

  submitLabel?: string
  isSubmitting?: boolean
  /** Greys out submit while the form is not ready, e.g. the record is still loading. */
  submitDisabled?: boolean
  /** Where Cancel goes; omit it together with onCancel to hide the button. */
  cancelTo?: string
  onCancel?: () => void
  cancelLabel?: string
  /** Extra controls on the left of the footer, e.g. Delete on an edit screen. */
  footerStart?: ReactNode

  /** Message of a failed save, shown above the fields. */
  error?: string
  /** Replaces the fields while the record being edited loads. */
  isLoading?: boolean
  /** A load that failed outright, so there is nothing to edit. */
  loadError?: string
  onRetry?: () => void
}

/**
 * The create / edit screen every admin page uses: title, a card of fields and a
 * footer with Cancel and Save. Form state is the caller's, so it works the same
 * with react-hook-form or a plain uncontrolled form.
 *
 *   <FormLayout title="Add role" onSubmit={handleSubmit(save)} isSubmitting={isPending}>
 *     <FormSection><TextField label="Name" {...register('role_name')} /></FormSection>
 *   </FormLayout>
 */
export function FormLayout({
  title,
  description,
  backTo,
  onSubmit,
  children,
  submitLabel = 'Save',
  isSubmitting = false,
  submitDisabled = false,
  cancelTo,
  onCancel,
  cancelLabel = 'Cancel',
  footerStart,
  error,
  isLoading = false,
  loadError,
  onRetry,
}: FormLayoutProps) {
  return (
    <div className="flex max-w-[1080px] flex-col gap-4">
      <PageHeader title={title} description={description} backTo={backTo} />

      {loadError ? (
        <div className="rounded-2xl border border-border bg-card">
          <ErrorBlock message={loadError} onRetry={onRetry} />
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {error && <ErrorBanner message={error} />}

          <div className="rounded-2xl border border-border bg-card">
            {isLoading ? (
              <LoadingBlock />
            ) : (
              <div className="flex flex-col gap-6 p-5">{children}</div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {footerStart}
            <div className="ml-auto flex items-center gap-2">
              {onCancel ? (
                <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
                  {cancelLabel}
                </Button>
              ) : (
                cancelTo && (
                  <ButtonLink to={cancelTo} variant="secondary">
                    {cancelLabel}
                  </ButtonLink>
                )
              )}
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={submitDisabled || isLoading}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}

/** A titled group of fields inside a FormLayout. */
export function FormSection({
  title,
  description,
  children,
}: {
  title?: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      {(title || description) && (
        <div className="flex flex-col gap-1">
          {title && <h2 className="text-[16px] font-bold">{title}</h2>}
          {description && (
            <p className="text-[13px] text-muted-foreground">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  )
}

/**
 * Fields side by side: two from tablet up, three on a desktop. Each cell lines
 * its field up from the top, so labels across a row sit on one line.
 */
export function FormGrid({
  children,
  /** Caps the row at two columns, for fields that need the extra room. */
  columns = 3,
}: {
  children: ReactNode
  columns?: 2 | 3
}) {
  return (
    <div
      className={cn(
        'grid items-start gap-x-5 gap-y-4 sm:grid-cols-2',
        columns === 3 && 'lg:grid-cols-3',
      )}
    >
      {children}
    </div>
  )
}
