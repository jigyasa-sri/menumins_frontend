import type { Branch, BranchInput, BranchOption } from '@/api/branches.types'
import { INSUPD_ACTION, LIST_ACTION } from '@/lib/action-types'
import { api, type ApiMessageResponse, type ApiSuccessResponse } from '@/lib/api'

/** Reads: list, detail and dropdown, told apart by action_type. */
const LIST_URL = '/api/v1/businesses/branch'
/** Writes: insert, update and delete, told apart by action_type. */
const INSUPD_URL = '/api/v1/businesses/branch-insupd'

/**
 * The list endpoint pages server side. The screens sort, search and page through
 * the rows they hold, so they ask for one full page of the API's largest size.
 */
const PAGE_LIMIT = 500

/**
 * `business_id` is the business selected in the header and goes with every call.
 * 0 means "All Businesses", which only a super admin may ask for, and which the
 * list and detail support but a save never does — a branch belongs to one business.
 */

/** Every branch of the business, with its location, contact and user count. */
export async function getBranches(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<Branch[]>>(LIST_URL, {
    action_type: LIST_ACTION.LIST,
    business_id: businessId,
    limit: PAGE_LIMIT,
    offset: 0,
  })
  return data.data
}

/** One branch. Throws 404 when the id is not a branch of this business. */
export async function getBranch(branchId: number, businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<Branch>>(LIST_URL, {
    action_type: LIST_ACTION.DETAIL,
    branch_id: branchId,
    business_id: businessId,
  })
  return data.data
}

/**
 * branch_id / branch_name pairs, for pickers such as "branches" on a user form.
 * Unlike the other dropdowns this one needs no page permission, so a user who may
 * manage members but not branches can still pick from them. It lists only the
 * branches the caller is attached to.
 */
export async function getBranchOptions(businessId: number) {
  const { data } = await api.post<ApiSuccessResponse<BranchOption[]>>(LIST_URL, {
    action_type: LIST_ACTION.DROPDOWN,
    business_id: businessId,
  })
  return data.data
}

/**
 * Returns the new branch's id. The code is left out when blank so the API makes one
 * from the city. Throws 409 when the name or code is taken in that business.
 */
export async function createBranch(input: BranchInput) {
  const { data } = await api.post<ApiSuccessResponse<{ branch_id: number }>>(
    INSUPD_URL,
    {
      action_type: INSUPD_ACTION.INSERT,
      business_id: input.business_id,
      branch_name: input.branch_name,
      ...(input.branch_code ? { branch_code: input.branch_code } : {}),
      address: input.address,
      pincode: input.pincode,
      contact_person: input.contact_person,
      contact_mobile: input.contact_mobile,
      is_active: input.is_active,
    },
  )
  return data.data.branch_id
}

/** The code is not sent: it is fixed once the branch exists. */
export async function updateBranch(branchId: number, input: BranchInput) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.UPDATE,
    branch_id: branchId,
    business_id: input.business_id,
    branch_name: input.branch_name,
    address: input.address,
    pincode: input.pincode,
    contact_person: input.contact_person,
    contact_mobile: input.contact_mobile,
    is_active: input.is_active,
  })
  return data
}

/** Throws 409 when the branch is still in use, or is the business's last active one. */
export async function deleteBranch(branchId: number, businessId: number) {
  const { data } = await api.post<ApiMessageResponse>(INSUPD_URL, {
    action_type: INSUPD_ACTION.DELETE,
    branch_id: branchId,
    business_id: businessId,
  })
  return data
}
