/**
 * Shapes of POST /menu/categories, /menu/categories-insupd and
 * /menu/categories-reorder. Categories belong to one branch.
 */

export type MenuCategory = {
  category_id: number
  business_id: number
  branch_id: number
  branch_name: string
  category_name: string
  description: string | null
  /** Lower comes first; equal orders fall back to the name. */
  display_order: number
  /** For the category picture once uploads exist; not used yet. */
  image_file_id: number | null
  is_active: boolean
  created_on: string
  modify_on: string | null
}

/** action_type 3: active categories, for pickers such as the item form. */
export type MenuCategoryOption = Pick<
  MenuCategory,
  'category_id' | 'category_name' | 'display_order'
>

/**
 * What the add / edit screens send. On update "" clears the description; a blank
 * display_order on insert puts the category after the last one.
 */
export type MenuCategoryInput = {
  category_name: string
  description: string
  display_order: number | null
  is_active: boolean
}

/** The business and branch every category call is made for (from the header). */
export type MenuScope = {
  businessId: number
  branchId: number
}

export type CategoryOrder = {
  category_id: number
  display_order: number
}
