import { track } from '../analytics'
import { arcade } from '../content/campaign'
import { arenas } from '../content/arenas'
import { useEffect, useRef, useState } from 'react'
import { Pause } from 'lucide-react'
import { Game } from '../engine/simulation'
import { useUI, ui, go, prefs } from '../store'
import { Touch } from '../components/Touch'
import { record } from '../persistence'
import { colors } from '../content/effects'
import { padName, keyLabel } from '../engine/input'
import { play } from '../audio'
export function Fight({ finish }: { finish: (game: Game) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { device, paused } = useUI()
  const [error, fail] = useState(false)
  const [g] = useState(() => {
    const { rules } = prefs()
    const game = new Game(
      rules.randomArena && rules.mode !== arcade
        ? { ...rules, arena: Math.floor(Math.random() * arenas.length) }
        : rules,
    )
    if (game.rules.powerups && !game.rules.competitive)
      game.seed = crypto.getRandomValues(new Uint32Array(1))[0]
    return game
  })
  const counted = useRef(false)
  const completed = useRef(false)
  useEffect(() => {
    if (!counted.current) {
      counted.current = true
      track('game_start', {mode:'normal',...(g.rules.mode === arcade ? {level:g.rules.stage+1} : {})})
      track(g.rules.mode === 3 ? 'mode_training' : g.rules.humans > 1 ? 'mode_local' : 'mode_solo',{mode:'normal'})
    }
    const control = new AbortController()
    import('../engine/rendering')
      .then(({ render }) => {
        if (!control.signal.aborted)
          return render(ref.current!, g, control.signal, () => {
            if (!completed.current) {
              completed.current = true
              const details = {mode:'normal' as const,duration_ms:g.time*1000/60,...(g.rules.mode===arcade?{level:g.rules.stage+1}:{})}
              const outcome = g.rules.humans===1 ? (g.winner===0?'win':'loss') : undefined
              track('game_end',{...details,outcome})
              if (g.rules.mode===arcade && g.winner===0) track('level_complete',{...details,outcome:'win'})
            }
            record(g)
            play('start')
            finish(g)
          })
      })
      .catch((e) => {
        console.error(e)
        fail(true)
      })
    return () => control.abort()
  }, [g, finish])
  return (
    <div ref={ref} className="game">
      <div className="hud">
        {g.players.map((p) => (
          <article
            key={p.id}
            style={{ borderColor: colors[g.rules.mode === 2 ? p.team : p.id] }}
          >
            <img />
            <div>
              <span />
              <small />
              <strong />
            </div>
            <b />
          </article>
        ))}
      </div>
      <div className="banner">...</div>
      <div className="timer" />
      <div className="notice" />
      {!paused && (
        <button
          className="round pause"
          aria-label="Pausa"
          onClick={() => ui({ paused: true })}
        >
          <Pause />
        </button>
      )}
      {!paused &&
        device !== 'pad' &&
        (device === 'touch' || navigator.maxTouchPoints > 0) && <Touch />}
      {(paused || error) && (
        <div className="overlay">
          <h1>{error ? 'Error de carga' : 'Pausa'}</h1>
          {!error && (
            <button
              className="gold"
              data-back
              onClick={() => ui({ paused: false })}
            >
              Continuar
            </button>
          )}
          {g.rules.mode === 3 && (
            <button
              onClick={() => {
                g.toggleDebug()
                ui({ paused: false })
              }}
            >
              Alternar hitboxes
            </button>
          )}
          {Array.from(
            { length: device === 'keyboard' ? Math.min(g.rules.humans, 2) : 1 },
            (_, j) => (
              <div key={j} className="legend">
                {device === 'keyboard' && <b>Teclado {j + 1}</b>}
                {[
                  'Saltar',
                  'Ligero',
                  'Fuerte',
                  'Especial',
                  'Esquiva',
                  'Recuperar',
                ].map((label, i) => (
                  <span key={label}>
                    <kbd>
                      {device === 'pad'
                        ? padName(prefs().pad[i + 4])
                        : keyLabel(prefs().keys[j][i + 4])}
                    </kbd>{' '}
                    {label}
                  </span>
                ))}
              </div>
            ),
          )}
          <button onClick={() => go('home')}>Salir al menú</button>
        </div>
      )}
    </div>
  )
}
