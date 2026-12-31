/**
 * Moving rows of an ordered list and working out what to save, for the reorder
 * screens (categories now, items later). Kept apart from the screen so the rules
 * can be read and tested on their own.
 */

/** The list with the row at `from` moved to `to`; out-of-range moves change nothing. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list
  }
  const next = [...list]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/**
 * New display orders, 1, 2, 3 ... in list order, for the rows whose order changed.
 * Rows that already sit at their number are left out, so a save sends only what moved.
 */
export function changedOrders<T>(
  list: T[],
  idOf: (row: T) => number,
  orderOf: (row: T) => number,
): { id: number; display_order: number }[] {
  return list.flatMap((row, index) =>
    orderOf(row) === index + 1 ? [] : [{ id: idOf(row), display_order: index + 1 }],
  )
}

/** Whether two lists hold the same ids in the same order. */
export function sameOrder<T>(a: T[], b: T[], idOf: (row: T) => number) {
  return a.length === b.length && a.every((row, index) => idOf(row) === idOf(b[index]))
}
