export type AgentThought = {
  agentId: string
  name: string
  thought: string
}

export type SquadResult = {
  squadId: string
  agents: AgentThought[]
  conclusion: string
}

export type Journey = {
  squads: SquadResult[]
}

export type StreamEvent =
  | { type: 'status'; phase: 'thinking' | 'writing' }
  | { type: 'journey'; journey: Journey }
  | { type: 'chunk'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string }
