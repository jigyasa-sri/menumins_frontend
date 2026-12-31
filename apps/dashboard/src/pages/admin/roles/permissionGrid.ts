import type {
  RolePage,
  RolePageAction,
  RolePermissionGrid,
} from '@/api/rolePermissions.types'

/**
 * The rules of the role permission grid, kept apart from the screen so they can be
 * read (and tested) on their own. A selection maps page_id to the ticked action ids.
 */
export type Selection = Record<number, number[]>

/** Ticking any action needs List on the same page; unticking List clears the rest. */
export const LIST_CODE = 'LIST'

/** The ticked actions the grid arrived with. */
export function initialSelection(grid: RolePermissionGrid): Selection {
  return Object.fromEntries(
    grid.pages.map((page) => [
      page.page_id,
      page.actions.filter((action) => action.is_assigned).map((action) => action.action_id),
    ]),
  )
}

/** Actions on a page the caller may tick / untick; none at all on a locked role. */
export function changeable(page: RolePage, locked: boolean): RolePageAction[] {
  return locked ? [] : page.actions.filter((action) => action.can_change)
}

/** Same ticks on every page, whatever the order they were ticked in. */
export function sameSelection(a: Selection, b: Selection) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) {
    const left = [...(a[Number(key)] ?? [])].sort((x, y) => x - y).join()
    const right = [...(b[Number(key)] ?? [])].sort((x, y) => x - y).join()
    if (left !== right) return false
  }
  return true
}

/** Sets the changeable actions of the given pages to all or none; the rest stay. */
export function setPages(
  selection: Selection,
  pages: RolePage[],
  on: boolean,
  locked: boolean,
): Selection {
  const next = { ...selection }
  for (const page of pages) {
    const free = changeable(page, locked).map((action) => action.action_id)
    const kept = (next[page.page_id] ?? []).filter((id) => !free.includes(id))
    next[page.page_id] = on ? [...kept, ...free] : kept
  }
  return next
}

/** One action ticked or unticked, with List pulled in or the rest cleared. */
export function toggleAction(
  selection: Selection,
  page: RolePage,
  action: RolePageAction,
  locked: boolean,
): Selection {
  if (locked || !action.can_change) return selection
  const current = new Set(selection[page.page_id] ?? [])
  const listAction = page.actions.find((item) => item.action_code === LIST_CODE)
  if (current.has(action.action_id)) {
    current.delete(action.action_id)
    // Nothing else on a page works without List; what the caller cannot change stays
    if (action.action_code === LIST_CODE) {
      for (const other of page.actions) if (other.can_change) current.delete(other.action_id)
    }
  } else {
    current.add(action.action_id)
    if (listAction && listAction.can_change) current.add(listAction.action_id)
  }
  return { ...selection, [page.page_id]: [...current] }
}

/** all / some / none of the changeable actions across these pages. */
export function stateOf(selection: Selection, pages: RolePage[], locked: boolean) {
  let total = 0
  let ticked = 0
  for (const page of pages) {
    for (const action of changeable(page, locked)) {
      total += 1
      if ((selection[page.page_id] ?? []).includes(action.action_id)) ticked += 1
    }
  }
  return {
    all: total > 0 && ticked === total,
    some: ticked > 0 && ticked < total,
    empty: total === 0,
  }
}

export type ModuleGroup = {
  module_id: number
  module_name: string
  sections: { key: string; title: string | null; pages: RolePage[] }[]
  pages: RolePage[]
}

/** Module > sub module > page, in the order the API sends the pages. */
export function groupPages(pages: RolePage[]): ModuleGroup[] {
  const modules = new Map<number, ModuleGroup>()
  for (const page of pages) {
    let group = modules.get(page.module_id)
    if (!group) {
      group = { module_id: page.module_id, module_name: page.module_name, sections: [], pages: [] }
      modules.set(page.module_id, group)
    }
    group.pages.push(page)
    const key = String(page.sub_module_id ?? 'none')
    let section = group.sections.find((item) => item.key === key)
    if (!section) {
      section = { key, title: page.sub_module_name, pages: [] }
      group.sections.push(section)
    }
    section.pages.push(page)
  }
  return [...modules.values()]
}

/** Pages whose name, module or sub module contains the search term. */
export function filterPages(pages: RolePage[], search: string): RolePage[] {
  const term = search.trim().toLowerCase()
  if (!term) return pages
  return pages.filter((page) =>
    `${page.page_name} ${page.module_name} ${page.sub_module_name ?? ''}`
      .toLowerCase()
      .includes(term),
  )
}

/**
 * What permission-insupd is sent: every page, with the ticks the caller may change
 * (possibly none). Actions they cannot change are left out: the API keeps those as
 * they are, and refuses one that is listed as if it were being given.
 */
export function toSavePayload(grid: RolePermissionGrid, selection: Selection) {
  return grid.pages.map((page) => {
    const free = new Set(changeable(page, false).map((action) => action.action_id))
    return {
      page_id: page.page_id,
      action_ids: (selection[page.page_id] ?? []).filter((id) => free.has(id)),
    }
  })
}
