'use client'

import { useEffect, useRef, useState } from 'react'
import Header from '@/components/Header'
import ChatComposer from '@/components/ChatComposer'
import ThinkingJourney from '@/components/ThinkingJourney'
import FinalAnswer from '@/components/FinalAnswer'
import type { Journey, StreamEvent } from '@/lib/types'

type Phase = 'idle' | 'thinking' | 'writing' | 'done' | 'error'

function Welcome({ onPick }: { onPick: (t: string) => void }) {
  const samples = [
    'اشرح لي الفرق بين React و Next.js',
    'أعطني خطة لتعلّم البرمجة في 30 يومًا',
    'اكتب دالة JavaScript لترتيب مصفوفة',
    'ما أفضل طريقة لتنظيم مشروع برمجي كبير؟',
  ]
  return (
    <div className="h-full grid place-items-center text-center px-2 py-8">
      <div className="w-full max-w-md">
        <div className="text-5xl mb-3">🧠</div>
        <h2 className="text-lg font-extrabold mb-1">أهلًا بك في مجلس العقول</h2>
        <p className="text-sm text-slate-400 mb-5 leading-7">
          اطرح سؤالك، وشاهد 20 عقلًا موزّعين على 5 أسراب يفكّرون أمامك ثم يصوغون لك جوابًا منظّمًا.
        </p>
        <div className="grid gap-2">
          {samples.map((s) => (
            <button
              key={s}
              onClick={() => onPick(s)}
              className="text-right text-[13px] rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 hover:border-sky-400/40 active:scale-[0.98] transition"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ThinkingLoader() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex items-center gap-3">
      <div className="flex gap-1">
        <span className="h-2 w-2 rounded-full bg-sky-400 animate-pulse-dot" />
        <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse-dot [animation-delay:0.2s]" />
        <span className="h-2 w-2 rounded-full bg-fuchsia-400 animate-pulse-dot [animation-delay:0.4s]" />
      </div>
      <span className="text-sm text-slate-300">المجلس يستدعي العقول العشرين…</span>
    </div>
  )
}

export default function Page() {
  const [question, setQuestion] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [journey, setJourney] = useState<Journey | null>(null)
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    requestAnimationFrame(() => {
      const el = scrollRef.current
      if (el) el.scrollTop = el.scrollHeight
    })
  }, [journey, answer, phase])

  async function send() {
    const q = question.trim()
    if (!q || phase === 'thinking' || phase === 'writing') return
    setSubmitted(q)
    setQuestion('')
    setJourney(null)
    setAnswer('')
    setError('')
    setPhase('thinking')

    try {
      const res = await fetch('/api/think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      })
      if (!res.body) throw new Error('لا يوجد رد من الخادم.')
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop() ?? ''
        for (const part of parts) {
          const line = part.trim()
          if (!line.startsWith('data:')) continue
          const json = line.slice(5).trim()
          if (!json) continue
          let ev: StreamEvent
          try {
            ev = JSON.parse(json) as StreamEvent
          } catch {
            continue
          }
          if (ev.type === 'journey') setJourney(ev.journey)
          else if (ev.type === 'status') setPhase(ev.phase)
          else if (ev.type === 'chunk') setAnswer((a) => a + ev.text)
          else if (ev.type === 'error') {
            setError(ev.message)
            setPhase('error')
          } else if (ev.type === 'done') setPhase('done')
        }
      }
      setPhase((p) => (p === 'error' ? p : 'done'))
    } catch (e: any) {
      setError(String(e?.message ?? e))
      setPhase('error')
    }
  }

  const busy = phase === 'thinking' || phase === 'writing'

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden">
      <Header />
      <main
        ref={scrollRef}
        className="scroll-area flex-1 overflow-y-auto px-3 py-3 space-y-3"
      >
        {phase === 'idle' && <Welcome onPick={(t) => setQuestion(t)} />}

        {submitted && (
          <div className="flex justify-start">
            <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-sky-500/90 to-violet-500/90 px-3.5 py-2.5 text-[14px] leading-7 shadow-lg whitespace-pre-wrap">
              {submitted}
            </div>
          </div>
        )}

        {phase === 'thinking' && !journey && <ThinkingLoader />}
        {journey && <ThinkingJourney journey={journey} />}

        {(answer || phase === 'writing') && phase !== 'error' && (
          <FinalAnswer text={answer} streaming={phase === 'writing'} />
        )}

        {phase === 'error' && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-rose-200 text-sm leading-7">
            ⚠️ {error}
          </div>
        )}
      </main>
      <ChatComposer
        value={question}
        onChange={setQuestion}
        onSend={send}
        disabled={busy}
      />
    </div>
  )
}
