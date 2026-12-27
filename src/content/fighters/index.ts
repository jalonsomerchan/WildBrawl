import marea from './marea'
import nube from './nube'
import roca from './roca'
import chispa from './chispa'
import bruno from './bruno'
import rayo from './rayo'
import pluma from './pluma'
import pincho from './pincho'
export interface Fighter {
  id: string
  name: string
  color: string
  weight: number
  speed: number
  accel: number
  jump: number
  power: number
  reach: number
  lift: number
  size: number
  special: {
    description: string
    effect:
      'quake' | 'roll' | 'bolt' | 'spikes' | 'gust' | 'surf' | 'moon' | 'ram'
    startingReach?: number
    launch?: number
    guardLight?: boolean
    name: string
    dash: number
    rise: number
    reach: number
    damage: number
    wind: number
    active: number
    lag: number
    spin: boolean
    radial: boolean
  }
}
export const fighters: Fighter[] = [
  chispa,
  bruno,
  rayo,
  pluma,
  pincho,
  marea,
  nube,
  roca,
]
export const portrait = (id: string) => '/assets/fighters/' + id + '.png'
