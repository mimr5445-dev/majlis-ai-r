'use client'

import { useEffect, useState } from 'react'
import { SQUADS } from '@/lib/agents'
import type { Journey, SquadResult } from '@/lib/types'
import SquadCard from './SquadCard'

const EMPTY: SquadResult = { squadId: '', agents: [], conclusion: '' }

export default function ThinkingJourney({
  journey,
  onComplete,
}: {
  journey: Journey
  onComplete?: () => void
}) {
  const [step, setStep] = useState(0)

  const stepsPerSquad = SQUADS.map((s) => s.agents.length + 1)
  const totalSteps = stepsPerSquad.reduce((a, b) => a + b, 0)

  useEffect(() => {
    setStep(0)
    let i = 0
    const timer = setInterval(() => {
      i += 1
      setStep(i)
      if (i >= totalSteps) {
        clearInterval(timer)
        onComplete?.()
      }
    }, 230)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey])

  let consumed = 0
  return (
    <div className="space-y-2.5">
      {SQUADS.map((squad) => {
        const result =
          journey.squads.find((s) => s.squadId === squad.id) ?? {
            ...EMPTY,
            squadId: squad.id,
            agents: squad.agents.map((a) => ({
              agentId: a.id,
              name: a.name,
              thought: 'يفكّر…',
            })),
          }
        const squadSteps = squad.agents.length + 1
        const localStart = consumed
        consumed += squadSteps
        const localStep = Math.max(0, Math.min(step - localStart, squadSteps))
        const revealedAgents = Math.min(localStep, squad.agents.length)
        const showConclusion = localStep >= squadSteps
        const isActive = step >= localStart && step < consumed
        return (
          <SquadCard
            key={squad.id}
            squad={squad}
            result={result}
            revealedAgents={revealedAgents}
            active={isActive}
            showConclusion={showConclusion}
          />
        )
      })}
    </div>
  )
}
