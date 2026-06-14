const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

function model(): string {
  return process.env.GEMINI_MODEL || 'gemini-2.0-flash'
}

function apiKey(): string {
  const k = process.env.GEMINI_API_KEY
  if (!k) throw new Error('مفتاح GEMINI_API_KEY غير مضبوط في متغيرات البيئة.')
  return k
}

type Part = { text?: string }

export async function generateJSON(prompt: string): Promise<string> {
  const url = BASE + '/' + model() + ':generateContent?key=' + apiKey()
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        responseMimeType: 'application/json',
        maxOutputTokens: 3072,
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error('فشل طلب Gemini (' + res.status + '): ' + t.slice(0, 300))
  }
  const data: any = await res.json()
  const parts: Part[] = data?.candidates?.[0]?.content?.parts ?? []
  return parts.map((p) => p.text ?? '').join('')
}

export async function* streamText(prompt: string): AsyncGenerator<string> {
  const url = BASE + '/' + model() + ':streamGenerateContent?alt=sse&key=' + apiKey()
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
    }),
  })
  if (!res.ok || !res.body) {
    const t = res.body ? await res.text() : ''
    throw new Error('فشل بث Gemini (' + res.status + '): ' + t.slice(0, 300))
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const json = trimmed.slice(5).trim()
      if (!json || json === '[DONE]') continue
      try {
        const obj: any = JSON.parse(json)
        const parts: Part[] = obj?.candidates?.[0]?.content?.parts ?? []
        const text = parts.map((p) => p.text ?? '').join('')
        if (text) yield text
      } catch {
        // تجاهل الأجزاء غير المكتملة
      }
    }
  }
}
