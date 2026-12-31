import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from 'cn'
import { useRole } from '@/api/roles.queries'
import {
  useRolePermissions,
  useSaveRolePermissions,
} from '@/api/rolePermissions.queries'
import type {
  RolePage,
  RolePageAction,
  RolePermissionGrid,
} from '@/api/rolePermissions.types'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NoAccess } from '@/components/common/NoAccess'
import { ErrorBlock, LoadingBlock } from '@/components/common/QueryState'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthStore, usePagePermission } from '@/store/auth.store'
import { ROLES_PATH } from '@/pages/admin/roles/roles.routes'
import {
  filterPages,
  groupPages,
  initialSelection,
  sameSelection,
  setPages as setPagesIn,
  stateOf as stateIn,
  toSavePayload,
  toggleAction as toggleIn,
  type Selection,
} from '@/pages/admin/roles/permissionGrid'

/** A checkbox that can also show "some ticked", for page and module rows. */
function TriCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  label,
  onChange,
  className,
}: {
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  /** Accessible name; the visible text sits next to it. */
  label: string
  onChange: () => void
  className?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked
  }, [indeterminate, checked])

  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className={cn(
        'size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    />
  )
}

/**
 * The permission grid of one role, the way DSErp lays it out: a card per module,
 * a row per page with its actions as checkboxes, and select / clear all.
 */
export function RolePermissionsPage() {
  const { roleId: roleIdParam } = useParams()
  const roleId = Number(roleIdParam)
  const { canView, can } = usePagePermission('ROLES')
  const role = useRole(roleId)
  const grid = useRolePermissions(roleId, role.data?.business_id ?? null)

  if (!canView || !can('PERMISSION')) {
    return <NoAccess what="role permissions" />
  }

  const error = role.error ?? grid.error
  if (error || role.isPending || grid.isPending || !grid.data) {
    return (
      <div className="flex max-w-[1080px] flex-col gap-4">
        <PermissionsHeader title="Permissions" onBack={undefined} />
        <div className="rounded-2xl border border-border bg-card">
          {error ? (
            <ErrorBlock
              message={getApiErrorMessage(error, 'Could not load this role’s permissions.')}
              onRetry={() => void (role.error ? role.refetch() : grid.refetch())}
            />
          ) : (
            <LoadingBlock />
          )}
        </div>
      </div>
    )
  }

  // A fresh grid (after a save, say) starts the editor over from what is stored
  return <PermissionEditor key={grid.dataUpdatedAt} grid={grid.data} />
}

function PermissionsHeader({
  title,
  description,
  onBack,
  children,
}: {
  title: string
  description?: string
  /** Leaving through here can ask first; without it the arrow is a plain link. */
  onBack: (() => void) | undefined
  children?: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Back to roles"
          title="Back to roles"
          onClick={onBack ?? (() => navigate(ROLES_PATH))}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-input bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 className="flex items-center gap-2 text-[24px] leading-tight font-bold">
            <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{title}</span>
          </h1>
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

function PermissionEditor({ grid }: { grid: RolePermissionGrid }) {
  const navigate = useNavigate()
  const sessionBusinesses = useAuthStore((state) => state.businesses)
  const loadSession = useAuthStore((state) => state.loadSession)
  const save = useSaveRolePermissions(grid.role_id, grid.business_id)

  // Owner has everything and the API refuses to change it
  const locked = grid.is_system
  const initial = useMemo(() => initialSelection(grid), [grid])
  const [selected, setSelected] = useState<Selection>(initial)
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState('')
  const [confirmingLeave, setConfirmingLeave] = useState(false)

  const isDirty = !sameSelection(selected, initial)
  const lockedCount = grid.pages.reduce(
    (count, page) => count + page.actions.filter((action) => !action.can_change).length,
    0,
  )

  // A reload or a closed tab would lose the changes without asking
  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const modules = useMemo(
    () => groupPages(filterPages(grid.pages, search)),
    [grid.pages, search],
  )

  const has = (pageId: number, actionId: number) =>
    (selected[pageId] ?? []).includes(actionId)

  function setPages(pages: RolePage[], on: boolean) {
    setSelected((previous) => setPagesIn(previous, pages, on, locked))
  }

  function toggleAction(page: RolePage, action: RolePageAction) {
    setSelected((previous) => toggleIn(previous, page, action, locked))
  }

  const stateOf = (pages: RolePage[]) => stateIn(selected, pages, locked)

  function toggleCollapse(moduleId: number) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(moduleId)) next.delete(moduleId)
      else next.add(moduleId)
      return next
    })
  }

  async function handleSave() {
    try {
      await save.mutateAsync(toSavePayload(grid, selected))
      toast.success(`Permissions of ${grid.role_name} saved`)
      // Someone holding this role sees the new menu straight away
      const holdsRole = sessionBusinesses.some((business) =>
        business.roles.some((item) => item.role_id === grid.role_id),
      )
      if (holdsRole) void loadSession().catch(() => undefined)
      navigate(ROLES_PATH)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save these permissions.'))
    }
  }

  function leave() {
    if (isDirty) setConfirmingLeave(true)
    else navigate(ROLES_PATH)
  }

  const everything = stateOf(grid.pages)

  return (
    <div className="flex max-w-[1080px] flex-col gap-4">
      <PermissionsHeader
        title={`Permissions: ${grid.role_name}`}
        description={grid.business_name}
        onBack={leave}
      >
        {!locked && (
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={everything.empty || everything.all}
              onClick={() => setPages(grid.pages, true)}
            >
              Select all
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="text-destructive"
              disabled={everything.empty || (!everything.all && !everything.some)}
              onClick={() => setPages(grid.pages, false)}
            >
              Clear all
            </Button>
            {isDirty && (
              <Button variant="ghost" size="sm" onClick={() => setSelected(initial)}>
                Discard changes
              </Button>
            )}
            <Button
              size="sm"
              loading={save.isPending}
              disabled={!isDirty}
              onClick={() => void handleSave()}
            >
              Save permissions
            </Button>
          </>
        )}
      </PermissionsHeader>

      {locked ? (
        <p className="flex items-center gap-2 rounded-[10px] border border-border bg-muted px-4 py-3 text-[14px] text-muted-foreground">
          <Lock className="size-4 shrink-0" aria-hidden="true" />
          {grid.role_name} is a system role: it has every permission, including on new
          pages, and cannot be changed.
        </p>
      ) : (
        lockedCount > 0 && (
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            Greyed-out actions are ones you do not have yourself, so you cannot give or
            take them away.
          </p>
        )
      )}

      <div className="relative max-w-[360px]">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          aria-label="Search pages"
          placeholder="Search pages..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-10 w-full rounded-xl border border-input bg-card pr-3.5 pl-10 text-[14px] placeholder:text-muted-foreground"
        />
      </div>

      {modules.length === 0 && (
        <div className="rounded-2xl border border-border bg-card py-12 text-center text-[14px] text-muted-foreground">
          No pages match “{search}”.
        </div>
      )}

      {modules.map((module) => {
        const isCollapsed = collapsed.has(module.module_id)
        const state = stateOf(module.pages)
        const pagesWithAny = module.pages.filter(
          (page) => (selected[page.page_id] ?? []).length > 0,
        ).length

        return (
          <section
            key={module.module_id}
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="flex items-center gap-3 border-b border-border bg-muted/60 px-4 py-3">
              <button
                type="button"
                onClick={() => toggleCollapse(module.module_id)}
                aria-expanded={!isCollapsed}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                {isCollapsed ? (
                  <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-primary" aria-hidden="true" />
                )}
                <span className="truncate text-[13px] font-bold tracking-wider uppercase">
                  {module.module_name}
                </span>
                <Badge variant={pagesWithAny > 0 ? 'accent' : 'neutral'}>
                  {pagesWithAny}/{module.pages.length}
                </Badge>
              </button>
              {!locked && (
                <label className="flex shrink-0 cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
                  <TriCheckbox
                    label={`Select all in ${module.module_name}`}
                    checked={state.all}
                    indeterminate={state.some}
                    disabled={state.empty}
                    onChange={() => setPages(module.pages, !state.all)}
                  />
                  Select all
                </label>
              )}
            </div>

            {!isCollapsed &&
              module.sections.map((section) => (
                <div key={section.key}>
                  {section.title && module.sections.length > 1 && (
                    <div className="border-b border-border/60 px-4 pt-3 pb-1.5 text-[12px] font-semibold text-muted-foreground uppercase">
                      {section.title}
                    </div>
                  )}
                  <div className="divide-y divide-border/60">
                    {section.pages.map((page) => {
                      const pageState = stateOf([page])
                      const hasAny = (selected[page.page_id] ?? []).length > 0
                      return (
                        <div
                          key={page.page_id}
                          className={cn(
                            'flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-4',
                            hasAny && 'bg-primary/[0.03]',
                          )}
                        >
                          <label
                            className={cn(
                              'flex shrink-0 items-center gap-2 sm:w-60',
                              !locked && !pageState.empty && 'cursor-pointer',
                            )}
                          >
                            {!locked && (
                              <TriCheckbox
                                label={`All actions on ${page.page_name}`}
                                checked={pageState.all}
                                indeterminate={pageState.some}
                                disabled={pageState.empty}
                                onChange={() => setPages([page], !pageState.all)}
                              />
                            )}
                            <FileText
                              className={cn(
                                'size-3.5 shrink-0',
                                hasAny ? 'text-primary' : 'text-muted-foreground/60',
                              )}
                              aria-hidden="true"
                            />
                            <span
                              className={cn(
                                'text-[14px] font-medium',
                                !hasAny && 'text-muted-foreground',
                              )}
                            >
                              {page.page_name}
                            </span>
                          </label>

                          <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2 pl-6 sm:pl-0">
                            {page.actions.map((action) => {
                              const isOn = has(page.page_id, action.action_id)
                              const isFixed = locked || !action.can_change
                              return (
                                <label
                                  key={action.action_id}
                                  title={
                                    isFixed && !locked
                                      ? 'You do not have this action yourself'
                                      : undefined
                                  }
                                  className={cn(
                                    'flex items-center gap-1.5 text-[13px]',
                                    isFixed ? 'cursor-not-allowed' : 'cursor-pointer',
                                    isOn ? 'font-medium' : 'text-muted-foreground',
                                  )}
                                >
                                  <TriCheckbox
                                    label={`${action.action_name} on ${page.page_name}`}
                                    checked={isOn}
                                    disabled={isFixed}
                                    onChange={() => toggleAction(page, action)}
                                  />
                                  {action.action_name}
                                  {isFixed && !locked && (
                                    <Lock className="size-3 text-muted-foreground" aria-hidden="true" />
                                  )}
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
          </section>
        )
      })}

      <ConfirmDialog
        open={confirmingLeave}
        title="Leave without saving?"
        description="The permissions you changed on this screen will be lost."
        confirmLabel="Leave"
        onConfirm={() => navigate(ROLES_PATH)}
        onCancel={() => setConfirmingLeave(false)}
      />
    </div>
  )
}
