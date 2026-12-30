/**
 * Shapes returned by /auth/common-details and /auth/permissions.
 * common-details comes straight from fn_user_common_details_get, so the field
 * names are the database's; permissions mirrors MenuModule / MenuPage in the API.
 */

/** users.user_type_id of a super admin; mirrors USER_TYPE in the API. */
export const SUPERADMIN_USER_TYPE_ID = 1

export type AuthUser = {
  user_id: number
  full_name: string
  email: string | null
  mobile_no: string | null
  user_type_id: number
  /** Status code of the user type, e.g. SUPERADMIN, OWNER. */
  user_type: string
  profile_file_id: number | null
  is_email_verified: boolean
  is_phone_verified: boolean
  /** True when the user must set a new password before working. */
  is_change_password: boolean
  is_mfa: boolean
}

export type BusinessRole = {
  role_id: number
  role_code: string
  role_name: string
}

export type BusinessBranch = {
  branch_id: number
  branch_code: string | null
  branch_name: string
}

export type BusinessSettings = {
  currency_code: string | null
  tax_enabled: boolean | null
  tax_percent: string | number | null
  price_includes_tax: boolean | null
}

export type FinancialYear = {
  fy_id: number
  financial_year: string
  from_date: string
  to_date: string
  is_closed: boolean
}

export type Business = {
  /** 0 = "All Businesses", the pseudo business a SUPERADMIN gets. */
  business_id: number
  business_name: string
  business_alias: string | null
  slug: string | null
  logo_file_id: number | null
  timezone: string | null
  status: { code: string; name: string } | null
  state: { state_id: number; state_name: string } | null
  city: { city_id: number; city_name: string } | null
  settings: BusinessSettings | null
  financial_year: FinancialYear | null
  roles: BusinessRole[]
  branches: BusinessBranch[]
}

/** Business / branch this session works in; 0 means all (SUPERADMIN), null means not chosen yet. */
export type CurrentScope = {
  business_id: number | null
  branch_id: number | null
}

export type CommonDetails = {
  user: AuthUser
  current: CurrentScope
  businesses: Business[]
}

/** One action the user may perform on a page, e.g. { code: 'CREATE' }. */
export type MenuAction = {
  id: number
  code: string
  name: string
}

export type MenuPage = {
  action_id: null
  role_id: null
  page_id: number
  /** Stable identifier to check a page against, e.g. MENU_ITEMS. */
  page_code: string
  page_name: string
  page_url: string | null
  page_icon: string | null
  page_order: number
  module_id: number
  module_name: string
  module_icon: string | null
  module_order_number: number
  /** 0 = the page sits directly under the module. */
  sub_module_id: number
  sub_module_name: string | null
  sub_module_order_number: number | null
  sub_module_icon: string | null
  action_list: MenuAction[]
}

export type MenuSubModule = {
  id: number
  name: string
  icon: string | null
  order_number: number
  page_list: MenuPage[]
  /** Always empty: sub modules are only one level deep. */
  sub_module_list: MenuSubModule[]
}

export type MenuModule = {
  id: number
  name: string
  icon: string | null
  order_number: number
  /** Pages directly under the module, with no sub module. */
  page_list: MenuPage[]
  sub_module_list: MenuSubModule[]
}

export type Permissions = {
  /** module > sub module > page tree, for building the menu. */
  module_list: MenuModule[]
  /** The same pages, flat, for permission checks. */
  page_list: MenuPage[]
}
