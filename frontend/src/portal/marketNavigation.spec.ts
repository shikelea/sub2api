import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import MarketCards from './MarketCards.vue'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import MarketTabs from './MarketTabs.vue'
import MonitorHero from '@/components/user/monitor/MonitorHero.vue'

const state = vi.hoisted(() => ({ enabled: true, isAuthenticated: true }))
vi.mock('./portal', () => ({ usePortal: () => ({ auth: state, settings: { value: null }, tr: (zh: string) => zh }) }))
vi.mock('@/utils/featureFlags', () => ({ isChannelMonitorRouteEnabled: () => state.enabled }))
vi.mock('@/composables/useClipboard', () => ({ useClipboard: () => ({ copyToClipboard: vi.fn() }) }))
vi.mock('@/api/channelMonitor', () => ({ list: vi.fn() }))
vi.mock('@/api/channelMonitorV2', () => ({ getMatrix: vi.fn(), getModels: vi.fn() }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))

describe('market monitoring', () => {
  it.each([[false, true], [true, false], [true, true]])(
    'respects sign-in (%s) and monitoring (%s)', (isAuthenticated, enabled) => {
      Object.assign(state, { isAuthenticated, enabled })
      const wrapper = mount(MarketTabs, { global: { stubs: { RouterLink: true } } })
      expect(wrapper.find('[to="/monitor"]').exists()).toBe(isAuthenticated && enabled)
    },
  )

  it('lists all visible groups before providers and resets to all when a group disappears', async () => {
    const groups = [1, 2].map((id) => ({
      id, name: 'group-' + id, platform: 'openai', rate_multiplier: id,
      models: [{ name: 'model-' + id, platform: 'openai', pricing: null }],
    })) as ModelPlazaGroup[]
    const view = mount(MarketCards, {
      props: { groups },
      global: { stubs: { RouterLink: true, Select: true, PlatformIcon: true } },
    })
    const options = view.findAll<HTMLInputElement>('aside details:first-of-type input')
    expect(options).toHaveLength(3)
    expect(options[0].element.checked).toBe(true)
    expect(view.findAll('article')).toHaveLength(2)
    await options[2].setValue()
    expect(view.findAll('article')).toHaveLength(1)
    expect(view.get('article').text()).toContain('model-2')
    await view.setProps({ groups: [groups[0]] })
    expect(options[0].element.checked).toBe(true)
    expect(view.get('article').text()).toContain('model-1')
    view.unmount()
  })

  it('does not claim availability until channels are present', async () => {
    const wrapper = mount(MonitorHero, {
      props: { overallStatus: null, window: '7d', intervalSeconds: 60, loading: false },
    })
    expect(wrapper.text()).not.toContain('channelStatus.overall')
    await wrapper.setProps({ overallStatus: 'operational' })
    expect(wrapper.text()).toContain('channelStatus.overall.operational')
  })
})
