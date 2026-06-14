import type { NextRequest } from 'next/server'
import { SQUADS } from '@/lib/agents'
import { buildJourneyPrompt, buildAnswerPrompt } from '@/lib/prompts'
import { generateJSON, streamText } from '@/lib/gemini'
import type { Journey, SquadResult } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function extractJson(text: string): any {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error('لم يُرجع النموذج JSON صالحًا.')
  return JSON.parse(text.slice(start, end + 1))
}

function fallbackJourney(): Journey {
  return {
    squads: SQUADS.map((s) => ({
      squadId: s.id,
      agents: s.agents.map((a) => ({
        agentId: a.id,
        name: a.name,
        thought: 'يدرس السؤال من زاوية ' + s.role + '…',
      })),
      conclusion: s.role,
    })),
  }
}

function normalizeJourney(raw: any): Journey {
  const squads: SquadResult[] = SQUADS.map((s) => {
    const found = raw?.squads?.find((x: any) => x?.squadId === s.id) ?? {}
    const agents = s.agents.map((a, i) => {
      const fa =
        found?.agents?.find((y: any) => y?.agentId === a.id) ?? found?.agents?.[i] ?? {}
      return {
        agentId: a.id,
        name: a.name,
        thought: String(fa?.thought ?? 'يفكّر…').trim() || 'يفكّر…',
      }
    })
    return {
      squadId: s.id,
      agents,
      conclusion: String(found?.conclusion ?? '').trim() || s.role,
    }
  })
  return { squads }
}

async function buildJourney(question: string): Promise<Journey> {
  try {
    const text = await generateJSON(buildJourneyPrompt(question))
    return normalizeJourney(extractJson(text))
  } catch {
    return fallbackJourney()
  }
}

export async function POST(req: NextRequest) {
  let question = ''
  try {
    const body = await req.json()
    question = String(body?.question ?? '').trim()
  } catch {
    // تجاهل
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: any) =>
        controller.enqueue(encoder.encode('data: ' + JSON.stringify(obj) + '\n\n'))
      try {
        if (!question) {
          send({ type: 'error', message: 'الرجاء كتابة سؤال.' })
          controller.close()
          return
        }
        if (!process.env.GEMINI_API_KEY) {
          send({
            type: 'error',
            message:
              'مفتاح Gemini غير مضبوط. أضِف GEMINI_API_KEY في إعدادات Vercel ثم أعد النشر.',
          })
          controller.close()
          return
        }

        send({ type: 'status', phase: 'thinking' })
        const journey = await buildJourney(question)
        send({ type: 'journey', journey })

        send({ type: 'status', phase: 'writing' })
        const conclusions = journey.squads
          .map((sq) => {
            const meta = SQUADS.find((s) => s.id === sq.squadId)
            return '• ' + (meta?.name ?? sq.squadId) + ': ' + sq.conclusion
          })
          .join('\n')

        let produced = false
        for await (const chunk of streamText(buildAnswerPrompt(question, conclusions))) {
          produced = true
          send({ type: 'chunk', text: chunk })
        }
        if (!produced) {
          send({ type: 'chunk', text: 'تعذّر توليد الجواب النهائي. حاول مرة أخرى.' })
        }
        send({ type: 'done' })
      } catch (e: any) {
        send({ type: 'error', message: String(e?.message ?? e) })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
