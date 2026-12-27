import { Howl } from 'howler'
import { prefs } from '../store'
const sounds = new Map<string, Howl>()
export function play(name: string, rate = 1) {
  const v = prefs().volume
  if (!v) return
  let sound = sounds.get(name)
  if (!sound) {
    sound = new Howl({ src: ['/assets/sounds/' + name + '.wav'] })
    sounds.set(name, sound)
  }
  sound.volume(v * 0.006)
  sound.rate(rate)
  sound.play()
}
