import { useMemo, useState, type ReactNode } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Inbox,
  RefreshCw,
  Search,
} from 'lucide-react'
import { cn } from 'cn'
import { Button } from '@/components/common/Button'
import { PageHeader, type BackLink } from '@/components/common/PageHeader'
import { EmptyBlock, ErrorBlock } from '@/components/common/QueryState'

export type ColumnAlign = 'left' | 'center' | 'right'

export type ListColumn<T> = {
  /** Unique within the column set; also the sort key. */
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  align?: ColumnAlign
  /** Tailwind width class for the column, e.g. 'w-[140px]'. */
  width?: string
  /** Drops the column on phones, where the table has no room for it. */
  hideOnMobile?: boolean
  /** Makes the column sortable: the value rows are compared by. */
  sortValue?: (row: T) => string | number | boolean | null | undefined
  /** Adds the column to what the search box matches. */
  searchValue?: (row: T) => string | null | undefined
}

export type ListLayoutProps<T> = {
  title: string
  description?: string
  backTo?: BackLink
  /** Buttons for the header, e.g. "Add role". */
  actions?: ReactNode
  /** Controls above the table, e.g. a status filter, shown beside the search box. */
  filters?: ReactNode

  columns: ListColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  /** Per-row buttons, pinned to a right-hand column. */
  rowActions?: (row: T) => ReactNode

  isLoading?: boolean
  /** Shows a quiet spinner on the refresh button while a background refetch runs. */
  isRefreshing?: boolean
  /** Message of a failed load; replaces the table. */
  error?: string
  onRetry?: () => void

  /** Omit to hide the search box. */
  searchPlaceholder?: string
  /** 0 turns pagination off and shows every row. */
  pageSize?: number
  emptyTitle?: string
  emptyDescription?: string
  /** Button shown in the empty state, e.g. the same "Add role" as the header. */
  emptyAction?: ReactNode
  /**
   * Adds a tick box to every row, e.g. for a bulk action. The caller keeps the ticked
   * keys; the header box ticks or clears the rows on the current page.
   */
  selection?: ListSelection<T>
}

export type ListSelection<T> = {
  selected: ReadonlySet<string | number>
  onChange: (next: Set<string | number>) => void
  /** Names the row for screen readers, e.g. the item's name. */
  rowLabel: (row: T) => string
}

type SortState = { key: string; descending: boolean } | null

const alignClass: Record<ColumnAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

const DEFAULT_PAGE_SIZE = 10
const SKELETON_ROWS = 5

/** Dates sort by their timestamp, booleans by true-first, everything else by text. */
function compare(a: unknown, b: unknown) {
  if (a === b) return 0
  if (a === null || a === undefined) return 1
  if (b === null || b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return a ? -1 : 1
  return String(a).localeCompare(String(b), undefined, { numeric: true })
}

/**
 * The listing screen every admin page uses: title, search, filters, a sortable
 * table and pagination. Searching, sorting and paging all happen here on the rows
 * handed in, which suits these admin lists — the API returns the whole set at once.
 *
 *   <ListLayout
 *     title="Roles"
 *     columns={columns}
 *     rows={roles}
 *     rowKey={(role) => role.role_id}
 *     isLoading={isPending}
 *     searchPlaceholder="Search roles..."
 *   />
 */
export function ListLayout<T>({
  title,
  description,
  backTo,
  actions,
  filters,
  columns,
  rows,
  rowKey,
  rowActions,
  isLoading = false,
  isRefreshing = false,
  error,
  onRetry,
  searchPlaceholder,
  pageSize = DEFAULT_PAGE_SIZE,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  selection,
}: ListLayoutProps<T>) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortState>(null)
  const [page, setPage] = useState(1)

  const searchable = useMemo(
    () => columns.filter((column) => column.searchValue !== undefined),
    [columns],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term || searchable.length === 0) return rows
    return rows.filter((row) =>
      searchable.some((column) =>
        (column.searchValue?.(row) ?? '').toLowerCase().includes(term),
      ),
    )
  }, [rows, search, searchable])

  const sorted = useMemo(() => {
    const column = sort && columns.find((item) => item.key === sort.key)
    if (!column?.sortValue) return filtered
    const { sortValue } = column
    const direction = sort?.descending ? -1 : 1
    // Sorting a copy keeps the order the API sent as the unsorted default
    return [...filtered].sort(
      (a, b) => compare(sortValue(a), sortValue(b)) * direction,
    )
  }, [filtered, sort, columns])

  const paginated = pageSize > 0
  const pageCount = paginated ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1
  // A search or a delete can leave the current page past the end of the list
  const currentPage = Math.min(page, pageCount)
  const visible = paginated
    ? sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : sorted

  function toggleSort(column: ListColumn<T>) {
    if (!column.sortValue) return
    setPage(1)
    setSort((current) =>
      current?.key === column.key
        ? current.descending
          ? null
          : { key: column.key, descending: true }
        : { key: column.key, descending: false },
    )
  }

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  const columnCount = columns.length + (rowActions ? 1 : 0) + (selection ? 1 : 0)

  const pageKeys = visible.map(rowKey)
  const tickedOnPage = selection
    ? pageKeys.filter((key) => selection.selected.has(key)).length
    : 0

  function togglePage() {
    if (!selection) return
    const next = new Set(selection.selected)
    if (tickedOnPage === pageKeys.length) pageKeys.forEach((key) => next.delete(key))
    else pageKeys.forEach((key) => next.add(key))
    selection.onChange(next)
  }

  function toggleRow(key: string | number) {
    if (!selection) return
    const next = new Set(selection.selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    selection.onChange(next)
  }
  const showToolbar = Boolean(searchPlaceholder) || Boolean(filters) || Boolean(onRetry)

  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader title={title} description={description} backTo={backTo}>
        {actions}
      </PageHeader>

      {showToolbar && (
        <div className="flex flex-wrap items-center gap-2">
          {searchPlaceholder && (
            <div className="relative min-w-0 grow sm:max-w-[320px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="h-10 w-full rounded-xl border border-input bg-card pr-3.5 pl-10 text-[14px] placeholder:text-muted-foreground"
              />
            </div>
          )}
          {filters}
          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetry}
              disabled={isRefreshing}
              className="ml-auto"
              aria-label="Refresh"
              title="Refresh"
            >
              <RefreshCw
                className={cn('size-4', isRefreshing && 'animate-spin')}
                aria-hidden="true"
              />
              Refresh
            </Button>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {error ? (
          <ErrorBlock message={error} onRetry={onRetry} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    {selection && (
                      <th scope="col" className="w-[1%] py-2.5 pr-1 pl-4">
                        <input
                          type="checkbox"
                          aria-label="Select all rows on this page"
                          className="size-4 cursor-pointer accent-primary align-middle"
                          disabled={isLoading || pageKeys.length === 0}
                          checked={pageKeys.length > 0 && tickedOnPage === pageKeys.length}
                          ref={(box) => {
                            if (box) {
                              box.indeterminate =
                                tickedOnPage > 0 && tickedOnPage < pageKeys.length
                            }
                          }}
                          onChange={togglePage}
                        />
                      </th>
                    )}
                    {columns.map((column) => {
                      const isSorted = sort?.key === column.key
                      const SortIcon = !isSorted
                        ? ChevronsUpDown
                        : sort.descending
                          ? ChevronDown
                          : ChevronUp

                      return (
                        <th
                          key={column.key}
                          scope="col"
                          aria-sort={
                            isSorted
                              ? sort.descending
                                ? 'descending'
                                : 'ascending'
                              : undefined
                          }
                          className={cn(
                            'px-4 py-2.5 text-[13px] font-semibold text-muted-foreground',
                            alignClass[column.align ?? 'left'],
                            column.width,
                            column.hideOnMobile && 'hidden md:table-cell',
                          )}
                        >
                          {column.sortValue ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(column)}
                              className={cn(
                                'inline-flex items-center gap-1.5 transition-colors hover:text-foreground',
                                isSorted && 'text-foreground',
                              )}
                            >
                              {column.header}
                              <SortIcon className="size-3.5" aria-hidden="true" />
                            </button>
                          ) : (
                            column.header
                          )}
                        </th>
                      )
                    })}
                    {rowActions && (
                      <th
                        scope="col"
                        className="w-[1%] px-4 py-2.5 text-right text-[13px] font-semibold text-muted-foreground"
                      >
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {isLoading
                    ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                        <tr key={index} className="border-b border-border last:border-0">
                          {Array.from({ length: columnCount }, (_, cell) => (
                            <td key={cell} className="px-4 py-2.5">
                              <span className="block h-4 w-full max-w-[160px] animate-pulse rounded bg-muted" />
                            </td>
                          ))}
                        </tr>
                      ))
                    : visible.map((row) => (
                        <tr
                          key={rowKey(row)}
                          className={cn(
                            'border-b border-border transition-colors last:border-0 hover:bg-muted/40',
                            selection?.selected.has(rowKey(row)) && 'bg-muted/40',
                          )}
                        >
                          {selection && (
                            <td className="py-2.5 pr-1 pl-4 align-middle">
                              <input
                                type="checkbox"
                                aria-label={`Select ${selection.rowLabel(row)}`}
                                className="size-4 cursor-pointer accent-primary align-middle"
                                checked={selection.selected.has(rowKey(row))}
                                onChange={() => toggleRow(rowKey(row))}
                              />
                            </td>
                          )}
                          {columns.map((column) => (
                            <td
                              key={column.key}
                              className={cn(
                                'px-4 py-2.5 align-middle',
                                alignClass[column.align ?? 'left'],
                                column.hideOnMobile && 'hidden md:table-cell',
                              )}
                            >
                              {column.cell(row)}
                            </td>
                          ))}
                          {rowActions && (
                            <td className="px-4 py-2 text-right whitespace-nowrap">
                              {rowActions(row)}
                            </td>
                          )}
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            {!isLoading && visible.length === 0 && (
              <EmptyBlock
                icon={<Inbox className="size-9" aria-hidden="true" />}
                title={search.trim() ? 'No matches' : emptyTitle}
                description={
                  search.trim()
                    ? `Nothing matches "${search.trim()}". Try a different search.`
                    : emptyDescription
                }
                action={search.trim() ? undefined : emptyAction}
              />
            )}

            {!isLoading && sorted.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-[13px] text-muted-foreground">
                <span>
                  {paginated
                    ? `Showing ${(currentPage - 1) * pageSize + 1}–${
                        (currentPage - 1) * pageSize + visible.length
                      } of ${sorted.length}`
                    : `${sorted.length} ${sorted.length === 1 ? 'record' : 'records'}`}
                </span>

                {paginated && pageCount > 1 && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label="Previous page"
                      disabled={currentPage === 1}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </Button>
                    <span className="font-semibold text-foreground">
                      Page {currentPage} of {pageCount}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label="Next page"
                      disabled={currentPage === pageCount}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
