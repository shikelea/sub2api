import { sanitizeUrl } from '@/utils/url'

export function brandName(name?: string | null): string {
  return name?.trim() || ''
}

export function updateFavicon(logoUrl: string): void {
  const sanitizedLogoUrl = sanitizeUrl(logoUrl, {
    allowRelative: true,
    allowDataUrl: true,
  })
  if (!sanitizedLogoUrl) {
    document.querySelector('link[data-site-favicon]')?.remove()
    return
  }

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }

  link.dataset.siteFavicon = 'true'
  link.removeAttribute('type')
  link.href = sanitizedLogoUrl
}
