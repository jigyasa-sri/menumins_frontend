/**
 * Every admin entity is read through one POST route and written through one
 * `-insupd` route, with `action_type` in the body saying which operation it is.
 * These mirror LIST_TYPE / INSUPD_TYPE in the API's admin.helpers.ts.
 */

/** POST /admin/<entity> */
export const LIST_ACTION = { LIST: 1, DETAIL: 2, DROPDOWN: 3 } as const

/** POST /admin/<entity>-insupd */
export const INSUPD_ACTION = { INSERT: 1, UPDATE: 2, DELETE: 3 } as const
