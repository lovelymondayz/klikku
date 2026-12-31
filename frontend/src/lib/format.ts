export function rupiah(amount: number | null | undefined): string {
  return `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`
}

export function dateTime(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never'
}

export function day(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'No date'
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`
}

/** COMPLETED becomes Completed, PRINTER_ERROR becomes Printer error. */
export function statusLabel(status: string): string {
  const s = (status || 'unknown').replace(/_/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}
