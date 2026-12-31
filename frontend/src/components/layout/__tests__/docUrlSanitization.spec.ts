import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const dir = dirname(fileURLToPath(import.meta.url))
const headerSource = readFileSync(resolve(dir, '../AppHeader.vue'), 'utf8')
const homeViewSource = readFileSync(resolve(dir, '../../../views/HomeView.vue'), 'utf8')
const keyUsageViewSource = readFileSync(resolve(dir, '../../../views/KeyUsageView.vue'), 'utf8')

const portal = readFileSync(resolve(dir, '../../../portal/portal.ts'), 'utf8')
const nav = readFileSync(resolve(dir, '../../../portal/PortalNav.vue'), 'utf8')

describe('doc_url sanitization', () => {
  it('keeps only the market entry in the console header', () => {
    expect(headerSource).not.toContain('docUrl')
    expect(headerSource).toContain('to="/market"')
  })

  it('HomeView imports sanitizeUrl', () => {
    expect(homeViewSource).toContain("import { sanitizeUrl } from '@/utils/url'")
  })

  it('HomeView applies sanitizeUrl to docUrl', () => {
    expect(homeViewSource).toContain('sanitizeUrl(appStore.cachedPublicSettings?.doc_url || appStore.docUrl')
  })

  it('KeyUsageView uses the shared navigation URL sanitizer', () => {
    expect(keyUsageViewSource).toContain('<PortalNav')
    expect(nav).toContain('usePortal()')
    expect(portal).toContain("import { sanitizeUrl } from '@/utils/url'")
  })

  it('KeyUsageView navigation applies sanitizeUrl to docUrl', () => {
    expect(keyUsageViewSource).toContain('<PortalNav')
    expect(nav).toContain('usePortal()')
    expect(portal).toContain('sanitizeUrl(app.docUrl')
  })
})
