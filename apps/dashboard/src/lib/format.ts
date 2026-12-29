/** Shown wherever a value is missing, so columns stay aligned. */
export const EMPTY_VALUE = '—'

const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Timestamps come back from the API as ISO strings; anything unparsable shows as a dash. */
function parse(value: string | Date | null | undefined) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value: string | Date | null | undefined) {
  const date = parse(value)
  return date ? dateFormat.format(date) : EMPTY_VALUE
}

export function formatDateTime(value: string | Date | null | undefined) {
  const date = parse(value)
  return date ? dateTimeFormat.format(date) : EMPTY_VALUE
}
