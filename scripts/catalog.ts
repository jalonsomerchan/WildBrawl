import { powers, icon } from '../src/engine/simulation/arcade'
import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { fighters, portrait } from '../src/content/fighters'
import { arenas, background, surface } from '../src/content/arenas'
import { clips } from '../src/engine/animation'
const frames = Array.from({ length: 144 }, (_, i) => ({
  x: (i % 8) * 160,
  y: Math.floor(i / 8) * 160,
  w: 160,
  h: 160,
}))
const resources = {
  powers: powers.map((p, i) => ({ id: p.name, icon: icon(i) })),
  fighters: fighters.map(({ id }) => ({
    id,
    portrait: portrait(id),
    sheet: '/assets/fighters/' + id + '.webp',
  })),
  arenas: arenas.map(({ id }) => ({
    id,
    background: background(id),
    surface: surface(id),
  })),
}
for (const { id, ...paths } of [
  ...resources.fighters,
  ...resources.arenas,
  ...resources.powers,
]) {
  for (const path of Object.values(paths))
    if (!existsSync('public' + path))
      throw new Error('Recurso ausente ' + id + ' ' + path)
}
for (const f of resources.fighters) {
  const b = readFileSync('public' + f.sheet)
  if (
    b.toString('ascii', 12, 16) !== 'VP8X' ||
    b.readUIntLE(24, 3) + 1 !== 1280 ||
    b.readUIntLE(27, 3) + 1 !== 2880 ||
    !(b[20] & 16)
  )
    throw new Error('Atlas incorrecto ' + f.id)
}
writeFileSync(
  'public/assets/catalog.json',
  JSON.stringify({ ...resources, anchor: [0.5, 1], frames, clips }, null, 2) +
    '\n',
)
