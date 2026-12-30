/**
 * Shapes of POST /admin/users and POST /admin/users-insupd. The field names are the
 * database's, the same as UserRow in the API's users.repository.ts.
 *
 * A user is an account that belongs to one or more businesses. These screens work
 * on their membership of the business selected in the header: the roles and
 * branches they hold there, and whether they are active there.
 */

export type UserRole = {
  role_id: number
  role_code: string
  role_name: string
  is_active: boolean
}

export type UserBranch = {
  branch_id: number
  branch_code: string
  branch_name: string
  is_active: boolean
}

export type User = {
  user_id: number
  full_name: string
  email: string | null
  mobile_no: string | null
  /** Status in this business; the same account can be active in another. */
  is_active: boolean
  /** Whether the account may log in at all, which is not ours to change here. */
  is_login_active: boolean
  is_email_verified: boolean
  is_phone_verified: boolean
  /** Holds an owner role here, so the business leans on them. */
  is_owner: boolean
  /** How many other businesses the same account belongs to. */
  other_business_count: number
  roles: UserRole[]
  branches: UserBranch[]
  last_login_on: string | null
  added_on: string
  modify_on: string | null
}

/** action_type 3: just enough of a user to put them in a picker. */
export type UserOption = Pick<User, 'user_id' | 'full_name'>

/**
 * What the add / edit screens send. Roles and branches replace whatever the user
 * holds in this business, and an empty mobile_no clears the stored one.
 */
export type UserInput = {
  business_id: number
  full_name: string
  email: string
  mobile_no: string
  role_ids: number[]
  branch_ids: number[]
  is_active: boolean
}

/** What action_type 1 answers with. */
export type UserCreated = {
  user_id: number
  /** false: the email already had an account, which was added to this business. */
  is_new_user: boolean
  /** false: the invite could not be emailed; a new user can still use "Forgot password". */
  email_sent: boolean
}
