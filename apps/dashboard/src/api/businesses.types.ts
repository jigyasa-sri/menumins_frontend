/**
 * Shapes of POST /businesses/business and POST /businesses/business-insupd. The field
 * names are the database's, the same as the API's business list / detail rows.
 */

/** status.status_id of the BUSINESS_STATUS group. */
export const BUSINESS_STATUS = {
  PENDING: 11,
  ACTIVE: 12,
  SUSPENDED: 13,
  CLOSED: 14,
} as const

export type BusinessStatusCode = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED'

export type BusinessRecord = {
  business_id: number
  business_name: string
  business_alias: string | null
  /** Public menu / QR address; made from the name at registration and never changes. */
  slug: string
  address: string | null
  state_id: number
  state_name: string
  city_id: number
  city_name: string
  pincode: string | null
  contact_person: string | null
  contact_mobile: string | null
  email: string | null
  website: string | null
  gstin: string | null
  pan_no: string | null
  timezone: string | null
  status_id: number
  status_code: BusinessStatusCode
  status_name: string
  owner_user_id: number | null
  owner_name: string | null
  owner_email: string | null
  branch_count: number
  user_count: number
  created_on: string
  modify_on: string | null
}

/**
 * What the register / edit screens send. On update every field goes as typed, so
 * "" clears an optional one. A business user may not change the name, GSTIN, PAN or
 * status: those are left out of their saves (see updateBusiness).
 */
export type BusinessInput = {
  business_name: string
  business_alias: string
  address: string
  state_id: number
  city_id: number
  pincode: string
  contact_person: string
  contact_mobile: string
  email: string
  website: string
  gstin: string
  pan_no: string
}

/** Register only: the owner, and an optional slug (made from the name when blank). */
export type BusinessRegisterInput = BusinessInput & {
  slug: string
  owner_name: string
  owner_email: string
  owner_mobile: string
}

/** What action_type 1 answers with. */
export type BusinessRegistered = {
  business_id: number
  /** The main branch made with the business. */
  branch_id: number
  owner_user_id: number
  /** false: the email already had an account, which became the owner. */
  is_new_owner: boolean
  /** false: the email could not be sent; the owner can use "Forgot password". */
  email_sent: boolean
}
