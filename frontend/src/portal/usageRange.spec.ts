import { describe, it, expect } from 'vitest'
import { change, usageSeries, usageSummary, comparisonRange } from './usageRange'
import type { TrendDataPoint, ModelStat } from '@/types'
describe('dashboard periods', () => {
  it('compares adjacent equal date spans across a leap day', () => {
    expect(comparisonRange('2024-03-01', '2024-03-07')).toEqual({
      start_date: '2024-02-23',
      end_date: '2024-02-29',
      days: 7,
    })
  })
  it('keeps sparse hourly samples aligned', () => {
    const series = usageSeries(
      '2024-02-28',
      1,
      true,
      [{ date: '2024-02-28 14:00', requests: 25 } as TrendDataPoint],
      'requests',
    )
    expect(series.values).toHaveLength(24)
    expect(series.values[14]).toBe(25)
    expect(series.values[13]).toBe(0)
  })
  it('weights average tokens by request count and avoids division by zero', () => {
    expect(
      usageSummary([
        { requests: 1, total_tokens: 30 },
        { requests: 2, total_tokens: 90 },
      ] as ModelStat[]),
    ).toEqual([2, 3, 120, 40])
    expect(usageSummary([])).toEqual([0, 0, 0, 0])
    expect(change(1, 0)).toBe('—')
    expect(change(3, 4)).toBe('-25%')
  })
})
