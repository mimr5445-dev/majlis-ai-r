import { TOTAL_AGENTS } from '@/lib/agents'

export default function Header() {
  return (
    <header className="shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-white/10 bg-white/[0.03] backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="grid place-items-center h-10 w-10 rounded-2xl bg-gradient-to-br from-sky-500 to-violet-500 shadow-lg shadow-sky-500/30 text-lg">
          🧠
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-extrabold leading-tight">مجلس العقول</h1>
          <p className="text-[11px] text-slate-400 leading-tight">
            رحلة تفكير جماعية بـ {TOTAL_AGENTS} عقلًا · مدعوم بـ Gemini
          </p>
        </div>
      </div>
    </header>
  )
}
