import type { User, UserCreated, UserInput, UserOption } from '@/api/users.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list, detail and dropdown, told apart by action_type. */
const LIST_URL = '/api/v1/admin/users'
/** Writes: add, update and remove from the business, told apart by action_type. */
const INSUPD_URL = '/api/v1/admin/users-insupd'

/**
 * The list endpoint pages server side. The screens sort, search and page through
 * the rows they hold, so they ask for one full page of the API's largest size;
 * a business past this many members needs the server-side filters instead.
 */
const PAGE_LIMIT = 500

/**
 * `business_id` is the business selected in the header and goes with every call:
 * users belong to one business at a time, so unlike roles there is no "All
 * Businesses" (0) view — the screens ask for a business to be picked first.
 */

/** Every member of the business, with the roles and branches they hold in it. */
export async function getUsers(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<User[]>>(LIST_URL, {
    action_type: LIST_ACTION.LIST,
    business_id: businessId,
    limit: PAGE_LIMIT,
    offset: 0,
  })
  return data.data
}

/** One member. Throws 404 when the id is not a member of this business. */
export async function getUser(userId: number, businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<User>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    user_id: userId,
    business_id: businessId,
  })
  return data.data
}

/** user_id / full_name pairs, for pickers such as "assigned to". */
export async function getUserOptions(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<UserOption[]>>(LIST_URL, {
    action_type: LIST_ACTION.DROPDOWN,
    business_id: businessId,
  })
  return data.data
}

/**
 * Adds a user to the business, creating the account when the email is new.
 * Throws 409 when they are already a member, or the email / mobile is taken.
 */
export async function createUser(input: UserInput) {
  const { data } = await api.post<ApiSuccessResponse<UserCreated>>(INSUPD_URL, {
    action_type: INSUPD_ACTION.INSERT,
    business_id: input.business_id,
    full_name: input.full_name,
    email: input.email,
    mobile_no: input.mobile_no,
    role_ids: input.role_ids,
    branch_ids: input.branch_ids,
    is_active: input.is_active,
  })
  return data.data
}

export async function updateUser(userId: number, input: UserInput) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    user_id: userId,
    business_id: input.business_id,
    full_name: input.full_name,
    email: input.email,
    mobile_no: input.mobile_no,
    role_ids: input.role_ids,
    branch_ids: input.branch_ids,
    is_active: input.is_active,
  })
  return data
}

/**
 * Takes the user out of this business; the account itself lives on, with whatever
 * other businesses it belongs to. Throws 409 for the last owner.
 */
export async function removeUser(userId: number, businessId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    user_id: userId,
    business_id: businessId,
  })
  return data
}
