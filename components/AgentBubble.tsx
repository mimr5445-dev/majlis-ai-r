export default function AgentBubble({
  name,
  thought,
  visible,
}: {
  name: string
  thought: string
  visible: boolean
}) {
  if (!visible) {
    return (
      <div className="flex items-center gap-2 px-1 py-1.5 opacity-60">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-pulse-dot" />
        <span className="text-[11px] text-slate-500">{name} يفكّر…</span>
      </div>
    )
  }
  return (
    <div className="animate-fade-up rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
      <div className="flex items-center gap-1.5 mb-0.5">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span className="text-[11px] font-bold text-slate-200">{name}</span>
      </div>
      <p className="text-[12.5px] leading-6 text-slate-300">{thought}</p>
    </div>
  )
}
