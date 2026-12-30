import type { ReactNode } from 'react'
import { cn } from 'cn'
import { PageHeader, type BackLink } from '@/components/common/PageHeader'
import { ErrorBlock, LoadingBlock } from '@/components/common/QueryState'
import { EMPTY_VALUE } from '@/lib/format'

export type DetailItem = {
  label: string
  value: ReactNode
  /** Takes the whole row rather than half of it, e.g. a long description. */
  wide?: boolean
}

export type DetailLayoutProps = {
  title: string
  description?: string
  backTo?: BackLink
  /** Buttons for the header, e.g. Edit. */
  actions?: ReactNode

  items: DetailItem[]
  isLoading?: boolean
  error?: string
  onRetry?: () => void
  /** Anything after the field grid, e.g. a related list. */
  children?: ReactNode
}

/**
 * The read-only screen every admin page uses for one record: a label / value grid
 * in a card, with the same header and states as the list and form layouts.
 */
export function DetailLayout({
  title,
  description,
  backTo,
  actions,
  items,
  isLoading = false,
  error,
  onRetry,
  children,
}: DetailLayoutProps) {
  return (
    <div className="flex max-w-[1080px] flex-col gap-4">
      <PageHeader title={title} description={description} backTo={backTo}>
        {actions}
      </PageHeader>

      <div className="rounded-2xl border border-border bg-card">
        {error ? (
          <ErrorBlock message={error} onRetry={onRetry} />
        ) : isLoading ? (
          <LoadingBlock />
        ) : (
          <dl className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.label}
                className={cn(
                  'flex flex-col gap-1',
                  item.wide && 'sm:col-span-2 lg:col-span-3',
                )}
              >
                <dt className="text-[13px] font-semibold text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="text-[15px]">{item.value ?? EMPTY_VALUE}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {!error && !isLoading && children}
    </div>
  )
}
