import type { SelectItem } from '@/components/common/Select'

/**
 * What the add / edit user screens let the caller change, mirroring the API's
 * rules (fn_user_insupd, fn_can_assign_role) so a save is not refused after the
 * fact. Kept apart from the screens so the rules can be read and tested on their own.
 */

export const OWNER_CODE = 'OWNER'

type Held = { id: number; name: string; is_active: boolean }

export type UserAccessInput = {
  isSuperAdmin: boolean
  /** The logged-in user. */
  callerId: number | null
  /** The caller holds the Owner role in this business. */
  callerIsOwner: boolean
  /** The member being edited; null on the add screen. */
  member: {
    user_id: number
    is_owner: boolean
    other_business_count: number
    roles: (Held & { code: string })[]
    branches: Held[]
  } | null
  /** Active roles of the business (the roles dropdown). */
  roles: { id: number; code: string; name: string }[]
  /** Active branches the caller may give (the branches dropdown). */
  branches: { id: number; name: string }[]
}

export type UserAccess = {
  roleOptions: SelectItem<number>[]
  branchOptions: SelectItem<number>[]
  /** Name, email and mobile are shown, not edited. */
  lockProfile: boolean
  /** Roles and status are shown, not edited: the caller is editing themselves. */
  lockRolesAndStatus: boolean
  /** Nothing can be saved: the member holds a role the caller may not give. */
  readOnly: boolean
  /** Why something is locked, for a note on the form. */
  notes: string[]
  /** The Remove button / row action is offered. */
  canRemove: boolean
}

/** Options from the dropdown, plus what the member holds that it no longer lists. */
function withHeld(
  options: { id: number; name: string }[],
  held: Held[],
): SelectItem<number>[] {
  const listed = new Set(options.map((option) => option.id))
  return [
    ...options.map((option) => ({ value: option.id, label: option.name })),
    // An inactive role or branch they still hold stays visible, so a save does not
    // silently drop it; it can be unticked but not picked anew
    ...held
      .filter((item) => !listed.has(item.id))
      .map((item) => ({
        value: item.id,
        label: item.is_active ? item.name : `${item.name} (inactive)`,
      })),
  ]
}

export function userAccess(input: UserAccessInput): UserAccess {
  const { isSuperAdmin, callerId, callerIsOwner, member } = input
  const mayGiveOwner = isSuperAdmin || callerIsOwner
  const isSelf =
    member !== null && callerId !== null && member.user_id === callerId

  // Only an owner (or a super admin) gives the Owner role
  const roles = input.roles.filter(
    (role) => mayGiveOwner || role.code !== OWNER_CODE,
  )
  const roleOptions = withHeld(
    roles,
    member?.roles.filter((role) => mayGiveOwner || role.code !== OWNER_CODE) ??
      [],
  )
  const branchOptions = withHeld(input.branches, member?.branches ?? [])

  const notes: string[] = []
  // An owner is changed only by an owner or a super admin
  const readOnly = member !== null && member.is_owner && !mayGiveOwner
  if (readOnly) notes.push('Only an owner can change another owner.')

  const lockProfile =
    !readOnly &&
    member !== null &&
    !isSuperAdmin &&
    member.other_business_count > 0
  if (lockProfile) {
    notes.push(
      'This user is in other businesses too, so only MenuMins support can change their name, email or mobile.',
    )
  }

  const lockRolesAndStatus = !readOnly && isSelf
  if (lockRolesAndStatus)
    notes.push('You cannot change your own roles or status.')

  return {
    roleOptions,
    branchOptions,
    lockProfile,
    lockRolesAndStatus,
    readOnly,
    notes,
    canRemove: member !== null && !isSelf && !readOnly,
  }
}

/** The member is the caller, or an owner a non-owner may not touch: no Remove for them. */
export function canRemoveRow(
  row: { user_id: number; is_owner: boolean },
  callerId: number | null,
  mayGiveOwner: boolean,
) {
  return row.user_id !== callerId && (mayGiveOwner || !row.is_owner)
}
