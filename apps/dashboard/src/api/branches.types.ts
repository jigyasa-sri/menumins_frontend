/**
 * Shapes of POST /businesses/branch and POST /businesses/branch-insupd. The field
 * names are the database's, the same as BranchRow in the API's branches.repository.ts.
 */

export type Branch = {
  branch_id: number
  business_id: number
  business_name: string
  /** Made from the city when a branch is created (NOIDA01, NOIDA02 ...); never changes. */
  branch_code: string
  branch_name: string
  address: string | null
  state_id: number
  state_name: string
  city_id: number
  city_name: string
  pincode: string | null
  contact_person: string | null
  contact_mobile: string | null
  is_active: boolean
  /** How many users are attached to this branch. */
  user_count: number
  created_on: string
  modify_on: string | null
}

/** action_type 3: just enough of a branch to put it in a picker. */
export type BranchOption = Pick<
  Branch,
  'branch_id' | 'branch_code' | 'branch_name' | 'business_id'
>

/**
 * What the create / edit screens send. A branch always belongs to one business.
 *
 * state_id and city_id are left out on purpose: on create the API falls back to the
 * business's own state and city, and on update a field left out is kept. They need a
 * state / city lookup endpoint before they can be edited here.
 */
export type BranchInput = {
  business_id: number
  branch_name: string
  /** Create only, and optional: blank lets the API make one from the city. */
  branch_code: string
  address: string
  pincode: string
  contact_person: string
  contact_mobile: string
  is_active: boolean
}
