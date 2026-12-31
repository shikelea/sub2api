import type { ModelPlazaGroup } from '@/api/modelPlaza'
import type { UserAvailableChannel } from '@/api/channels'
import { formatScaled } from '@/utils/pricing'
export const usd = (value?: number | null) => (value == null ? '—' : formatScaled(value, 1, 2))
export function offer(group: ModelPlazaGroup, name: string, channels: UserAvailableChannel[] = []) {
  const model = group.models.find((m) => m.name === name)!
  const pricing = model.pricing
  const mode = pricing?.billing_mode ?? 'token'
  const media =
    (mode === 'image' && group.image_rate_independent) || (mode === 'video' && group.video_rate_independent)
  const rate = media
    ? mode === 'image'
      ? (group.image_rate_multiplier ?? 1)
      : Math.max(0, group.video_rate_multiplier ?? 1)
    : (group.user_rate_multiplier ?? group.rate_multiplier)
  const tiered = !!pricing?.intervals?.length
  const value = (price?: number | null) =>
    price == null || tiered ? null : Number((price * rate * (mode === 'token' ? 1e6 : 1)).toPrecision(10))
  const names = channels
    .filter((c) =>
      c.platforms.some(
        (p) => p.groups.some((g) => g.id === group.id) && p.supported_models.some((m) => m.name === name),
      ),
    )
    .map((c) => c.name)
  return {
    group,
    model,
    mode,
    rate,
    tiered,
    media,
    names,
    input: value(pricing?.input_price),
    output: value(pricing?.output_price),
    read: value(pricing?.cache_read_price),
    write: value(pricing?.cache_write_price),
    unit: value(pricing?.per_request_price),
  }
}
export function summary(name: string, groups: ModelPlazaGroup[]) {
  const offers = groups.map((g) => offer(g, name)).sort((a, b) => a.rate - b.rate)
  const tokens = offers.filter((o) => o.mode === 'token')
  const ref = offers.find((o) => o.model.official_pricing)?.model.official_pricing
  const min = (values: (number | null)[]) =>
    values.some((v) => v != null) ? Math.min(...values.filter((v): v is number => v !== null)) : null
  const base = (price?: number | null) => (price == null ? null : price * 1e6)
  const input = min(tokens.map((o) => o.input))
  const output = min(tokens.map((o) => o.output))
  const unitMode = offers[0]?.mode
  const unit =
    unitMode && unitMode !== 'token' && offers.every((o) => o.mode === unitMode)
      ? min(offers.map((o) => o.unit))
      : null
  const rate = offers.length
    ? '×' +
      offers[0].rate +
      (offers[0].rate !== offers[offers.length - 1].rate ? ' – ×' + offers[offers.length - 1].rate : '')
    : '—'
  return {
    categories: [...new Set(offers.map((o) => categoryFor(o.model.pricing?.billing_mode)))],
    offers,
    unit,
    unitMode,
    input,
    output,
    rate,
    refIn: base(ref?.input_price),
    refOut: base(ref?.output_price),
  }
}
// The plaza exposes billing modes, not a general model capability list.
function categoryFor(mode?: string): 'text' | 'image' | 'video' | 'other' {
  if (mode === 'token') return 'text'
  if (mode === 'image' || mode === 'video') return mode
  return 'other'
}
export function categoryNames(tr: (zh: string, en: string) => string) {
  return {
    text: tr('文本', 'Text'),
    image: tr('图像', 'Image'),
    video: tr('视频', 'Video'),
    other: tr('其他', 'Other'),
  }
}
