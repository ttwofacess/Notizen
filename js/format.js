const relativeTime = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

export function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export function formatRelative(timestamp) {
  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const units = [['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit)
  }
  return 'ahora mismo'
}
