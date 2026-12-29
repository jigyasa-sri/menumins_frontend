import type { MenuModule, MenuPage, MenuSubModule } from '@/api/auth.types'

/** A page the user may open. `url` is null for pages with no route yet. */
export type NavPage = {
  kind: 'page'
  id: string
  label: string
  url: string | null
  icon: string | null
}

/** A module or sub module: a row that opens to reveal its children. */
export type NavGroup = {
  kind: 'group'
  id: string
  label: string
  icon: string | null
  children: NavItem[]
}

export type NavItem = NavPage | NavGroup

const toPage = (page: MenuPage): NavPage => ({
  kind: 'page',
  id: `page-${page.page_id}`,
  label: page.page_name,
  url: page.page_url,
  icon: page.page_icon,
})

const toSubModule = (sub: MenuSubModule): NavGroup => ({
  kind: 'group',
  id: `sub-${sub.id}`,
  label: sub.name,
  icon: sub.icon,
  children: sub.page_list.map(toPage),
})

/**
 * The permissions tree as the sidebar renders it: module > sub module > page.
 * The API returns everything already sorted, so the order is kept as it comes.
 * Pages sitting directly under a module come before that module's sub modules.
 */
export function buildNav(modules: MenuModule[]): NavGroup[] {
  return modules.map((module) => ({
    kind: 'group',
    id: `module-${module.id}`,
    label: module.name,
    icon: module.icon,
    children: [
      ...module.page_list.map(toPage),
      ...module.sub_module_list.map(toSubModule),
    ],
  }))
}

/**
 * Whether `pathname` is this page or a screen nested under it, e.g. the create form
 * at /UserManagement/Roles/create. Matching is case insensitive, the same as the
 * router's, so the menu does not depend on how page_url is capitalised.
 */
function matchesPage(url: string | null, pathname: string): boolean {
  if (!url) return false
  const page = url.toLowerCase()
  const current = pathname.toLowerCase()
  return current === page || current.startsWith(`${page}/`)
}

/**
 * Ids of every group holding `pathname`, at any depth. Used both to open those
 * groups and to mark them active while one of their pages is the current one.
 */
export function groupsContaining(items: NavItem[], pathname: string): Set<string> {
  const found = new Set<string>()

  const walk = (nodes: NavItem[]): boolean =>
    nodes.reduce((hit, node) => {
      if (node.kind === 'page') return matchesPage(node.url, pathname) || hit
      if (!walk(node.children)) return hit
      found.add(node.id)
      return true
    }, false)

  walk(items)
  return found
}
