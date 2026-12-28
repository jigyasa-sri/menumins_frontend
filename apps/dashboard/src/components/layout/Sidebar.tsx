import { useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight, House } from 'lucide-react'
import { cn } from 'cn'
import { Logo, LogoMark } from '@/components/Logo'
import { NavIcon } from '@/lib/icons'
import { buildNav, groupsContaining, type NavItem } from '@/lib/navigation'
import { useAuthStore } from '@/store/auth.store'
import { useUiStore } from '@/store/ui.store'

/** Indent per level; the deepest the API nests is module > sub module > page. */
const indentByDepth = ['px-3', 'pl-7 pr-3', 'pl-11 pr-3']

const rowClass =
  'flex h-11 w-full items-center gap-3 rounded-xl text-[15px] font-semibold transition-colors'
const activeClass = 'bg-cream text-espresso'
const idleClass = 'text-sand/85 hover:bg-white/8 hover:text-cream'

export function Sidebar() {
  const modules = useAuthStore((state) => state.modules)
  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed)
  const { pathname } = useLocation()

  const nav = useMemo(() => buildNav(modules), [modules])
  const activeGroups = useMemo(
    () => groupsContaining(nav, pathname),
    [nav, pathname],
  )

  // Groups start out following the current page, and the user's clicks override that.
  // Tagging the overrides with the path they were made on drops them on navigation,
  // which keeps the group holding the new page open without an effect to re-sync.
  const [overrides, setOverrides] = useState<{
    path: string
    open: Record<string, boolean>
  }>({ path: pathname, open: {} })
  const openOverrides = overrides.path === pathname ? overrides.open : {}

  const isGroupOpen = (id: string) => openOverrides[id] ?? activeGroups.has(id)

  function toggleGroup(id: string) {
    // Nothing nested is visible while collapsed, so opening a group opens the rail too
    if (collapsed) {
      setSidebarCollapsed(false)
      setOverrides({ path: pathname, open: { ...openOverrides, [id]: true } })
      return
    }
    setOverrides({
      path: pathname,
      open: { ...openOverrides, [id]: !isGroupOpen(id) },
    })
  }

  return (
    <aside
      className={cn(
        'relative flex h-full shrink-0 flex-col bg-espresso transition-[width] duration-200',
        collapsed ? 'w-[76px]' : 'w-[272px]',
      )}
    >
      <div
        className={cn(
          // Same height as the header, so the wordmark lines up with it
          'flex h-16 shrink-0 items-center text-[#f0d2b0]',
          collapsed ? 'justify-center' : 'px-5',
        )}
      >
        {collapsed ? <LogoMark /> : <Logo />}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-3">
        <ul className="flex flex-col gap-1">
          {/* Home of the shell, so it is fixed rather than a page from permissions */}
          <li>
            <NavLink
              to="/"
              end
              title={collapsed ? 'Dashboard' : undefined}
              className={({ isActive }) =>
                cn(
                  rowClass,
                  indentByDepth[0],
                  collapsed && 'justify-center px-0',
                  isActive ? activeClass : idleClass,
                )
              }
            >
              <House className="size-5 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">Dashboard</span>}
            </NavLink>
          </li>

          {nav.map((item) => (
            <NavNode
              key={item.id}
              item={item}
              depth={0}
              collapsed={collapsed}
              isGroupOpen={isGroupOpen}
              activeGroups={activeGroups}
              onToggleGroup={toggleGroup}
            />
          ))}
        </ul>
      </nav>

      {/* Straddles the sidebar's right edge, level with the header beside it */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute top-[18px] -right-3.5 z-10 flex size-7 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-muted"
      >
        {collapsed ? (
          <ChevronRight className="size-4" aria-hidden="true" />
        ) : (
          <ChevronLeft className="size-4" aria-hidden="true" />
        )}
      </button>
    </aside>
  )
}

type NavNodeProps = {
  item: NavItem
  depth: number
  collapsed: boolean
  isGroupOpen: (id: string) => boolean
  activeGroups: Set<string>
  onToggleGroup: (id: string) => void
}

function NavNode({ item, depth, collapsed, ...rest }: NavNodeProps) {
  const indent = indentByDepth[Math.min(depth, indentByDepth.length - 1)]

  if (item.kind === 'page') {
    // A page with no route yet is shown, but cannot be opened
    if (!item.url) {
      return (
        <li>
          <span
            aria-disabled="true"
            className={cn(rowClass, indent, 'text-sand/40', collapsed && 'justify-center px-0')}
          >
            <NavIcon name={item.icon} className="size-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </span>
        </li>
      )
    }

    return (
      <li>
        <NavLink
          to={item.url}
          title={collapsed ? item.label : undefined}
          className={({ isActive }) =>
            cn(
              rowClass,
              indent,
              collapsed && 'justify-center px-0',
              isActive ? activeClass : idleClass,
            )
          }
        >
          <NavIcon name={item.icon} className="size-5 shrink-0" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </NavLink>
      </li>
    )
  }

  const isOpen = !collapsed && rest.isGroupOpen(item.id)
  const holdsCurrentPage = rest.activeGroups.has(item.id)

  return (
    <li>
      <button
        type="button"
        onClick={() => rest.onToggleGroup(item.id)}
        aria-expanded={isOpen}
        title={collapsed ? item.label : undefined}
        className={cn(
          rowClass,
          indent,
          collapsed && 'justify-center px-0',
          // Collapsed, this row is the only sign of the page open inside it
          holdsCurrentPage && collapsed ? activeClass : idleClass,
          holdsCurrentPage && !collapsed && 'text-cream',
        )}
      >
        <NavIcon name={item.icon} className="size-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="grow truncate text-left">{item.label}</span>
            <ChevronRight
              aria-hidden="true"
              className={cn('size-4 shrink-0 transition-transform', isOpen && 'rotate-90')}
            />
          </>
        )}
      </button>

      {isOpen && (
        <ul className="mt-1 flex flex-col gap-1">
          {item.children.map((child) => (
            <NavNode key={child.id} item={child} depth={depth + 1} collapsed={collapsed} {...rest} />
          ))}
        </ul>
      )}
    </li>
  )
}
