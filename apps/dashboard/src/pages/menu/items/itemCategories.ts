import type { MenuCategoryOption } from '@/api/menuCategories.types'
import type { SelectItem } from '@/components/common/Select'

/**
 * The category picker: the branch's active categories, plus the item's own one when
 * it is inactive (it is not in the dropdown), so the edit form still shows it and a
 * save does not move the item by accident.
 */
export function categoryPickerOptions(
  active: MenuCategoryOption[],
  current?: { category_id: number; category_name: string } | null,
): SelectItem<number>[] {
  const options = active.map((category) => ({
    value: category.category_id,
    label: category.category_name,
  }))
  if (current && !options.some((option) => option.value === current.category_id)) {
    options.push({
      value: current.category_id,
      label: `${current.category_name} (inactive)`,
    })
  }
  return options
}
