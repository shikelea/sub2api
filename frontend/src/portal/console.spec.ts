import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import MonthlyUsage from './MonthlyUsage.vue'
import KeyGuide from './KeyGuide.vue'

const { getDashboardModels, copyToClipboard } = vi.hoisted(() => ({
  getDashboardModels: vi.fn(), copyToClipboard: vi.fn(),
}))
vi.mock('@/api/usage', () => ({ getDashboardModels }))
vi.mock('@/composables/useClipboard', () => ({ useClipboard: () => ({ copyToClipboard }) }))
vi.mock('./portal', () => ({ usePortal: () => ({
  auth: { isSimpleMode: false }, settings: { subscription_enabled: true },
  base: 'https://example.test/v1', docs: '/docs/intro', tr: (zh: string) => zh,
}) }))

describe('Personal console', () => {
  it('expands the guide inline with the configured address and no extra links', async () => {
    const view = mount(KeyGuide, { global: { stubs: { RouterLink: true } } })
    expect(view.text()).not.toContain('我的订阅')
    expect(view.text()).not.toContain('开发文档')
    expect(view.find('ol').exists()).toBe(false)
    await view.get('button').trigger('click')
    const actions = view.findAll('li button')
    await actions[0].trigger('click')
    expect(view.emitted('create')).toHaveLength(1)
    await actions[1].trigger('click')
    expect(copyToClipboard).toHaveBeenCalledWith('https://example.test/v1')
    await view.get('button').trigger('click')
    expect(view.find('ol').exists()).toBe(false)
  })

  it('keeps the latest month when an earlier request finishes late', async () => {
    let finish!: (response: unknown) => void
    getDashboardModels.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    const view = mount(MonthlyUsage)
    getDashboardModels.mockResolvedValueOnce({ models: ['a', 'b'].map(model => ({
      model, requests: 12, total_tokens: 90, actual_cost: 0.125, cost: 2,
    })) })
    await view.get('input').setValue('2024-02')
    await flushPromises()
    expect(getDashboardModels).toHaveBeenLastCalledWith(expect.objectContaining({
      start_date: '2024-02-01', end_date: '2024-02-29',
    }))
    finish({ models: [] })
    await flushPromises()
    expect(view.findAll('dd').map(item => item.text())).toEqual(['0.25', '4.00', '24', '180'])
    await view.get('button').trigger('click')
    expect(view.findAll('tbody tr')).toHaveLength(2)
  })

  it('distinguishes errors from months without requests', async () => {
    getDashboardModels.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ models: [] })
    const view = mount(MonthlyUsage)
    await flushPromises()
    await view.get('button').trigger('click')
    await flushPromises()
    expect(view.text()).toContain('暂无调用记录')
  })
})
