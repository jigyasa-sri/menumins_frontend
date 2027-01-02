/**
 * Shapes of POST /menu/items, /menu/items-insupd, /menu/items-availability and
 * /menu/items-reorder. Items belong to one category of one branch.
 */

export type FoodType = 'VEG' | 'NON_VEG' | 'EGG'

export type MenuItem = {
  item_id: number
  business_id: number
  branch_id: number
  branch_name: string
  category_id: number
  category_name: string
  /** An item of an inactive category is not on the menu, whatever its own status. */
  category_is_active: boolean
  item_name: string
  description: string | null
  /** 0 = complimentary, e.g. water. */
  price: number
  /** The business's currency (business_setting). */
  currency_code: string | null
  food_type: FoodType
  image_url: string | null
  /** For uploaded pictures once uploads exist; not used yet. */
  image_file_id: number | null
  /** Position within its category; lower comes first. */
  display_order: number
  /** In stock today; separate from is_active (on the menu). */
  is_available: boolean
  is_active: boolean
  created_on: string
  modify_on: string | null
}

/**
 * What the add / edit screens send. On update "" clears description and image_url;
 * a blank display_order on insert (or on a move to another category) puts the item
 * last in its category.
 */
export type MenuItemInput = {
  category_id: number
  item_name: string
  description: string
  price: number
  food_type: FoodType
  image_url: string
  display_order: number | null
  is_available: boolean
  is_active: boolean
}

export type ItemOrder = {
  item_id: number
  display_order: number
}
