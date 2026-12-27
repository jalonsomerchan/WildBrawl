import { Game, defaults } from '../src/engine/simulation'
import { fighters } from '../src/content/fighters'
import { arenas } from '../src/content/arenas'
const stats = fighters.map((c) => ({
  name: c.name,
  wins: 0,
  games: 0,
  timeout: 0,
}))
for (const [i] of fighters.entries()) {
  for (const [j] of fighters.entries()) {
    if (i === j) continue
    for (const [arena] of arenas.entries())
      for (const seed of [771, 17, 29, 381, 172]) {
        const g = new Game({
          ...defaults,
          humans: 0,
          arena,
          picks: [i, j],
          minutes: 2,
        })
        g.seed = seed
        while (g.winner < 0) g.step([])
        stats[g.winner === 0 ? i : j].wins++
        for (const n of [i, j]) {
          stats[n].games++
          stats[n].timeout += Number(g.time >= 7200)
        }
      }
  }
}
for (const { name, wins, games, timeout } of stats)
  console.log(name, wins, games, timeout)
