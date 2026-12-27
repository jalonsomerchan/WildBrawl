import { arcade, survival } from '../content/campaign'
import { prefs, set } from '../store'
import type { Game } from '../engine/simulation'
export function record(g: Game) {
  if (g.rules.mode === 3) return
  const stats = { ...prefs().stats }
  for (const p of g.players.slice(0, g.rules.humans)) {
    const [games, wins, kos] = stats[p.c.id] || [0, 0, 0]
    stats[p.c.id] = [
      games + 1,
      wins + Number(p.team === g.players[g.winner].team),
      kos + p.kos,
    ]
  }
  const { cleared, bestKO } = prefs()
  const hero = g.players[0]
  if (g.rules.mode === arcade && g.winner === 0) {
    set({
      stats,
      cleared: {
        ...cleared,
        [hero.c.id]: Math.max(cleared[hero.c.id] ?? 0, g.rules.stage + 1),
      },
    })
  } else if (g.rules.mode === survival)
    set({ stats, bestKO: Math.max(bestKO, hero.kos) })
  else set({ stats })
}
