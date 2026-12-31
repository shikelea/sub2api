import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import MarketTabs from './MarketTabs.vue'
import MonitorHero from '@/components/user/monitor/MonitorHero.vue'

const state = vi.hoisted(() => ({ enabled: true, isAuthenticated: true }))
vi.mock('./portal', () => ({ usePortal: () => ({ auth: state, tr: (zh: string) => zh }) }))
vi.mock('@/utils/featureFlags', () => ({ isChannelMonitorRouteEnabled: () => state.enabled }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))

describe('market monitoring', () => {
  it.each([[false, true], [true, false], [true, true]])(
    'respects sign-in (%s) and monitoring (%s)', (isAuthenticated, enabled) => {
      Object.assign(state, { isAuthenticated, enabled })
      const wrapper = mount(MarketTabs, { global: { stubs: { RouterLink: true } } })
      expect(wrapper.find('[to="/monitor"]').exists()).toBe(isAuthenticated && enabled)
    },
  )

  it('does not claim availability until channels are present', async () => {
    const wrapper = mount(MonitorHero, {
      props: { overallStatus: null, window: '7d', intervalSeconds: 60, loading: false },
    })
    expect(wrapper.text()).not.toContain('channelStatus.overall')
    await wrapper.setProps({ overallStatus: 'operational' })
    expect(wrapper.text()).toContain('channelStatus.overall.operational')
  })
})
