import type { BackLink } from '@/components/common/PageHeader'

/**
 * The root URL is pages.page_url as the permissions API sends it, because that is
 * what the sidebar links to. A super admin lands on the list of businesses there;
 * anyone else lands on the profile of the business picked in the header.
 */
export const BUSINESS_PATH = '/Settings/Business'
export const BUSINESS_CREATE_PATH = `${BUSINESS_PATH}/create`

export const businessPath = (businessId: number) => `${BUSINESS_PATH}/${businessId}`
export const businessEditPath = (businessId: number) =>
  `${BUSINESS_PATH}/${businessId}/edit`

/** Patterns for the router; the helpers above build the links themselves. */
export const BUSINESS_ROUTES = {
  root: BUSINESS_PATH,
  create: BUSINESS_CREATE_PATH,
  show: `${BUSINESS_PATH}/:businessId`,
  edit: `${BUSINESS_PATH}/:businessId/edit`,
} as const

export const BACK_TO_BUSINESSES: BackLink = {
  to: BUSINESS_PATH,
  label: 'Back to businesses',
}

export const BACK_TO_PROFILE: BackLink = {
  to: BUSINESS_PATH,
  label: 'Back to business profile',
}
