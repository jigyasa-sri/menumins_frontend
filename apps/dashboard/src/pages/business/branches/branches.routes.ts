import type { BackLink } from '@/components/common/PageHeader'

/**
 * The list URL is pages.page_url as the permissions API sends it, because that is
 * what the sidebar links to: change it here and the router, the sidebar link and
 * every link between the four screens stay in step.
 */
export const BRANCHES_PATH = '/Settings/Branches'
export const BRANCH_CREATE_PATH = `${BRANCHES_PATH}/create`

export const branchPath = (branchId: number) => `${BRANCHES_PATH}/${branchId}`
export const branchEditPath = (branchId: number) =>
  `${BRANCHES_PATH}/${branchId}/edit`

/** Patterns for the router; the helpers above build the links themselves. */
export const BRANCH_ROUTES = {
  list: BRANCHES_PATH,
  create: BRANCH_CREATE_PATH,
  show: `${BRANCHES_PATH}/:branchId`,
  edit: `${BRANCHES_PATH}/:branchId/edit`,
} as const

export const BACK_TO_BRANCHES: BackLink = {
  to: BRANCHES_PATH,
  label: 'Back to branches',
}
