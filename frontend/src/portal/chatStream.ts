export async function readChat(response: Response, append: (text: string) => void) {
  if (!response.ok) throw new Error(String(response.status))
  if (response.headers.get('content-type')?.includes('application/json')) {
    const data = await response.json()
    const text = data.choices?.[0]?.message?.content
    if (typeof text === 'string') append(text)
    return
  }
  if (!response.body) throw new Error('empty')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      pending += decoder.decode(value, { stream: !done })
      const lines = pending.split(/\r?\n/)
      pending = done ? '' : (lines.pop() ?? '')
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const raw = line.slice(5).trim()
        if (!raw) continue
        if (raw === '[DONE]') return
        const data = JSON.parse(raw)
        if (data.error) throw new Error('stream')
        const text = data.choices?.[0]?.delta?.content
        if (typeof text === 'string') append(text)
      }
      if (done) return
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
}
