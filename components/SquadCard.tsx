import type { Squad } from '@/lib/agents'
import type { SquadResult } from '@/lib/types'
import AgentBubble from './AgentBubble'

export default function SquadCard({
  squad,
  result,
  revealedAgents,
  active,
  showConclusion,
}: {
  squad: Squad
  result: SquadResult
  revealedAgents: number
  active: boolean
  showConclusion: boolean
}) {
  return (
    <div
      className={
        'rounded-2xl border p-3 transition-all duration-300 ' +
        (active
          ? 'border-white/25 bg-white/[0.05] shadow-lg ' + squad.glow
          : 'border-white/10 bg-white/[0.02]')
      }
    >
      <div className="flex items-center gap-2.5 mb-2.5">
        <div
          className={
            'grid place-items-center h-9 w-9 rounded-xl bg-gradient-to-br text-base shrink-0 ' +
            squad.gradient
          }
        >
          {squad.emoji}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-slate-100">{squad.name}</h3>
            {active && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 animate-pulse">
                يفكّر الآن
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 truncate">{squad.role}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-1.5">
        {result.agents.map((a, i) => (
          <AgentBubble
            key={a.agentId}
            name={a.name}
            thought={a.thought}
            visible={i < revealedAgents}
          />
        ))}
      </div>

      {showConclusion && result.conclusion && (
        <div className="mt-2.5 animate-fade-up rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent px-3 py-2">
          <p className="text-[11px] font-bold text-slate-400 mb-0.5">الخلاصة</p>
          <p className="text-[12.5px] leading-6 text-slate-200">{result.conclusion}</p>
        </div>
      )}
    </div>
  )
}
