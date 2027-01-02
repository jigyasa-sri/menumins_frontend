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

const moneyFormats = new Map<string, Intl.NumberFormat>()

/**
 * An amount in the business's currency (business_setting.currency_code), e.g. ₹159
 * or ₹159.50; paise are shown only when there are any. An unknown code falls back
 * to the plain number with the code, so a bad setting never breaks a screen.
 */
export function formatMoney(amount: number | null | undefined, currencyCode?: string | null) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return EMPTY_VALUE
  const code = (currencyCode || 'INR').toUpperCase()
  const fraction = Number.isInteger(amount) ? 0 : 2
  const key = `${code}-${fraction}`
  let format = moneyFormats.get(key)
  if (!format) {
    try {
      format = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: code,
        minimumFractionDigits: fraction,
        maximumFractionDigits: fraction,
      })
    } catch {
      return `${amount.toFixed(fraction)} ${code}`
    }
    moneyFormats.set(key, format)
  }
  return format.format(amount)
}
