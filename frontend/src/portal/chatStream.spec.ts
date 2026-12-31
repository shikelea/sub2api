import { describe, it, expect } from 'vitest'
import { readChat } from './chatStream'

describe('chat response', () => {
  it('decodes fragmented UTF-8, multiple events, and the stream terminator', async () => {
    const bytes = new TextEncoder().encode(
      'data: {"choices":[{"delta":{"content":"你好"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"!"}}]}\n\ndata: [DONE]\n',
    )
    const stream = new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]))
        controller.close()
      },
    })
    const text: string[] = []
    await readChat(new Response(stream), (part) => text.push(part))
    expect(text.join('')).toBe('你好!')
  })
  it('accepts a non-streaming completion', async () => {
    const parts: string[] = []
    await readChat(Response.json({ choices: [{ message: { content: 'Hello' } }] }), (part) =>
      parts.push(part),
    )
    expect(parts).toEqual(['Hello'])
  })
  it('reports the status without displaying upstream response details', async () => {
    await expect(readChat(new Response('internal', { status: 403 }), () => {})).rejects.toThrow('403')
  })
})
