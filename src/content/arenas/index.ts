export interface Platform {
  x: number
  y: number
  w: number
  travel: number
}
export interface Arena {
  id: string
  name: string
  platforms: Platform[]
  spawns: number[]
  limit: number
  zoom: number
}
function arena(
  id: string,
  name: string,
  width: number,
  limit: number,
  ...extra: number[][]
): Arena {
  return {
    id,
    name,
    limit,
    zoom: 1280 / (width + 340),
    spawns: [-0.23, 0.23, -0.4, 0.4].map((v) => 640 + v * width),
    platforms: [[640, 540, width], ...extra].map(([x, y, w, travel = 0]) => ({
      x,
      y,
      w,
      travel,
    })),
  }
}
export const arenas = [
  arena(
    'bosque',
    'Bosque encantado',
    840,
    180,
    [394, 398, 220],
    [850, 357, 230],
    [604, 232, 185],
  ),
  arena(
    'castillo',
    'Castillo flotante',
    730,
    230,
    [218, 380, 195],
    [1062, 380, 195],
  ),
  arena(
    'fabrica',
    'Fábrica de juguetes',
    860,
    170,
    [410, 376, 215, 132],
    [870, 376, 215, 132],
    [640, 225, 230, -100],
  ),
  arena('puerto', 'Puerto pirata', 910, 150, [578, 360, 360], [910, 224, 175]),
  arena(
    'volcan',
    'Volcán',
    610,
    260,
    [207, 456, 198],
    [1073, 456, 198],
    [640, 335, 250],
  ),
  arena(
    'ciudad',
    'Ciudad nocturna',
    885,
    175,
    [326, 409, 202],
    [550, 282, 200],
    [838, 195, 222],
    [977, 368, 166],
  ),
  arena(
    'jardin',
    'Jardín gigante',
    778,
    198,
    [330, 365, 255],
    [766, 420, 210],
    [940, 266, 233],
  ),
  arena('hielo', 'Montaña helada', 944, 155, [439, 350, 250], [841, 350, 250]),
  arena(
    'templo',
    'Templo del desierto',
    690,
    235,
    [194, 450, 180],
    [1086, 450, 180],
    [640, 337, 380],
    [335, 200, 170],
    [945, 200, 170],
  ),
  arena(
    'espacio',
    'Laboratorio espacial',
    800,
    200,
    [370, 351, 210, 85],
    [910, 351, 210, -85],
    [640, 245, 190],
  ),
  arena(
    'atlantida',
    'Atlántida',
    816,
    210,
    [323, 372, 206],
    [957, 372, 206],
    [640, 269, 270, 112],
  ),
  arena(
    'sakura',
    'Santuario Sakura',
    914,
    160,
    [295, 396, 195],
    [465, 251, 178],
    [811, 251, 178],
    [985, 396, 195],
  ),
  arena(
    'amatista',
    'Gruta de amatista',
    736,
    224,
    [242, 442, 168],
    [1038, 442, 168],
    [640, 351, 295],
    [640, 183, 170],
  ),
  arena(
    'regata',
    'Regata aérea',
    866,
    200,
    [360, 400, 233, 115],
    [835, 300, 267, 157],
    [454, 174, 175, -115],
  ),
]
export const background = (id: string) => '/assets/arenas/' + id + '.webp'
export const surface = (id: string) => '/assets/arenas/' + id + '.png'
