import type { ModelPlazaGroup } from '@/api/modelPlaza'
import type { UserAvailableChannel } from '@/api/channels'
import { formatScaled } from '@/utils/pricing'
import reference from './referenceModels.json'
// Extracted from the upstream v0.2.34 LiteLLM catalog. Only exact model IDs match.
interface Metadata {
  input?: number
  output?: number
  read?: number
  context?: number
  max?: number
  mode?: string
  media?: string[]
  reason?: boolean
  tools?: boolean
  vision?: boolean
}
const info = new Map<string, Metadata>(Object.entries(reference))
export const size = (n?: number) =>
  !n
    ? '—'
    : n >= 1e6
      ? Number((n / 1e6).toFixed(3)) + 'M'
      : n >= 1000
        ? Number((n / 1000).toFixed(2)) + 'K'
        : String(n)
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
  const meta = info.get(name) ?? {}
  const offers = groups.map((g) => offer(g, name)).sort((a, b) => a.rate - b.rate)
  const tokens = offers.filter((o) => o.mode === 'token')
  const ref = offers.find((o) => o.model.official_pricing)?.model.official_pricing
  const min = (values: (number | null)[]) =>
    values.some((v) => v != null) ? Math.min(...values.filter((v): v is number => v !== null)) : null
  const base = (price?: number | null) => (price == null ? null : price * 1e6)
  const input = offers.length ? min(tokens.map((o) => o.input)) : base(meta.input)
  const output = offers.length ? min(tokens.map((o) => o.output)) : base(meta.output)
  const rate = offers.length
    ? '×' +
      offers[0].rate +
      (offers[0].rate !== offers[offers.length - 1].rate ? ' – ×' + offers[offers.length - 1].rate : '')
    : '—'
  return {
    meta,
    offers,
    input,
    output,
    rate,
    refIn: base(ref ? ref.input_price : meta.input),
    refOut: base(ref ? ref.output_price : meta.output),
  }
}
export function capability(meta: Metadata, tr: (zh: string, en: string) => string) {
  return [
    meta.reason && tr('推理', 'Reasoning'),
    meta.tools && tr('工具调用', 'Tools'),
    meta.vision && tr('视觉理解', 'Vision'),
    meta.max && tr('最大输出 ', 'Max output ') + size(meta.max),
  ]
    .filter(Boolean)
    .join(' · ')
}
