export const left = 1,
  right = 2,
  up = 4,
  down = 8,
  jump = 16,
  light = 32,
  heavy = 64,
  special = 128,
  dodge = 256,
  recover = 512,
  pause = 1024
export const axis = (bits: number, a: number, b: number) =>
  Number(!!(bits & b)) - Number(!!(bits & a))
export const edges = (held: number, previous: number) => ({
  held,
  pressed: held & ~previous,
  released: previous & ~held,
})
