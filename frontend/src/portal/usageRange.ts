import type { ModelStat, TrendDataPoint } from '@/types'
import { formatDateLocalInput } from '@/utils/format'
export function comparisonRange(start: string, end: string) {
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
  const shift = (day: string) => {
    const d = new Date(day + 'T12:00:00')
    d.setDate(d.getDate() - days)
    return formatDateLocalInput(d)
  }
  return { start_date: shift(start), end_date: shift(end), days }
}
export function usageSummary(rows: ModelStat[]) {
  const requests = rows.reduce((n, r) => n + r.requests, 0)
  const tokens = rows.reduce((n, r) => n + r.total_tokens, 0)
  return [rows.filter((r) => r.requests > 0).length, requests, tokens, requests ? tokens / requests : 0]
}
export function usageSeries(
  start: string,
  days: number,
  hourly: boolean,
  data: TrendDataPoint[],
  metric: 'requests' | 'total_tokens',
) {
  const map = new Map(
    data.map((p) => [p.date.replace('T', ' ').slice(0, hourly ? 13 : 10), p[metric] ?? 0]),
  )
  const labels: string[] = [],
    values: (number | null)[] = []
  const day = new Date(start + 'T12:00:00')
  const now = new Date()
  const cutoff = formatDateLocalInput(now) + ' ' + String(now.getHours()).padStart(2, '0')
  for (let i = 0; i < days; i++) {
    const date = formatDateLocalInput(day)
    for (let h = 0; h < (hourly ? 24 : 1); h++) {
      const key = date + (hourly ? ' ' + String(h).padStart(2, '0') : '')
      labels.push(key + (hourly ? ':00' : ''))
      values.push(key > cutoff ? null : (map.get(key) ?? 0))
    }
    day.setDate(day.getDate() + 1)
  }
  return { labels, values }
}
export function change(now: number, previous: number) {
  return previous === 0
    ? now === 0
      ? '0%'
      : '—'
    : (now > previous ? '+' : '') + Number((((now - previous) / previous) * 100).toFixed(2)) + '%'
}
