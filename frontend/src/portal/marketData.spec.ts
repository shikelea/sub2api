import { describe, it, expect } from 'vitest'
import { offer, summary } from './marketData'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
function group(rate: number, mode = 'token') {
  return {
    rate_multiplier: rate,
    models: [
      {
        name: 'test',
        pricing: { billing_mode: mode, input_price: 2e-6, output_price: 8e-6, per_request_price: 0.5 },
      },
    ],
  } as ModelPlazaGroup
}
describe('market rates', () => {
  it('uses only server billing modes and does not guess missing data from known names', () => {
    const unknown = group(1)
    unknown.models[0].pricing = null
    const data = summary('test', [
      group(1),
      group(2, 'image'),
      group(1, 'video'),
      group(1, 'per_request'),
      unknown,
    ])
    expect(data.unit).toBeNull()
    expect(data.categories).toEqual(['text', 'video', 'other', 'image'])
    expect(summary('gpt-4o', [])).toMatchObject({
      categories: [],
      refIn: null,
      refOut: null,
      input: null,
      output: null,
    })
  })
  it('uses personal overrides including zero without modifying reference prices', () => {
    const g = group(2)
    g.user_rate_multiplier = 0.6
    expect(offer(g, 'test')).toMatchObject({ rate: 0.6, input: 1.2, output: 4.8 })
    g.user_rate_multiplier = 0
    expect(summary('test', [g, group(3)])).toMatchObject({ input: 0, output: 0, rate: '×0 – ×3' })
  })
  it('does not scale image units by a million or apply the regular multiplier', () => {
    const g = group(3, 'image')
    g.image_rate_independent = true
    g.image_rate_multiplier = 0.5
    expect(offer(g, 'test').unit).toBe(0.25)
    expect(summary('test', [g])).toMatchObject({ input: null, unit: 0.25, unitMode: 'image' })
  })
  it('does not show a flat quote for tiered rates or an unknown model', () => {
    const g = group(1)
    g.models[0].pricing!.intervals = new Array(2)
    expect(offer(g, 'test').input).toBeNull()
    expect(summary('no-such-model', []).input).toBeNull()
  })
})
