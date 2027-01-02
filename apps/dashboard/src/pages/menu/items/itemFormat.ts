import type { FoodType } from '@/api/menuItems.types'
import { formatMoney } from '@/lib/format'

export const FOOD_TYPE_LABEL: Record<FoodType, string> = {
  VEG: 'Veg',
  NON_VEG: 'Non-veg',
  EGG: 'Egg',
}

/** 0 is complimentary (e.g. water), so it reads "Free" rather than ₹0. */
export function formatPrice(price: number, currencyCode: string | null | undefined) {
  return price === 0 ? 'Free' : formatMoney(price, currencyCode)
}
