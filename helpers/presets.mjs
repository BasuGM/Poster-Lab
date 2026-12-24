// Original layouts refined for production typography.
// Paper: 600 x 800. Palette slot 0 is background. Rectangles and circles use centres.
// Text uses left alphabetic baseline. Angles in degrees. Final two text layers are fixed labels.
const names = [
  'Helvetica Study', 'Loud', 'Editorial', 'Compression',
  'Bauhaus 23', 'Orbital', 'Equilibrium', 'Playground',
  'Afterglow', 'Chromatic', 'Daybreak', 'Spectrum',
  'Swiss Order', 'Modular', 'Offset', 'Exhibition',
]
const palettes = [
  'ffe22f 101010 eb4330 ffffff',
  'f4381b 141212 ffdca8 ffffff',
  'f6e9d8 1f2240 f59b79 ffffff',
  '231d54 e2ff52 eabefa ffffff',
  'f1ead8 171715 e64120 1546b1',
  '161538 f6a4b8 ff6335 c2edce',
  'ffd4a8 1e1e19 184eb2 f05533',
  'e3efa2 162738 e465ad 6756ec',
  '24134e f9573a ffab5c 82dbcc',
  '1925a9 f7496b fbe05e fef3ce',
  'fff0cf 821144 ed4a33 ffa441',
  '260e40 7d6bff f563ba b6f371',
  'faf5eb 191919 f33f1c 222222',
  'e7e3fa 1c2249 6860fa fc6145',
  'eafe71 171717 ff6748 444ce2',
  '133c36 f1facf f36d4c bdde94',
]
const SANS = 'Inter, sans-serif'
const DISPLAY = 'Archivo, sans-serif'
const SERIF = 'Playfair Display, serif'
const MONO = 'Geist Mono, monospace'

export const presets = names.map((name, n) => {
  const route = ['type', 'form', 'colour', 'grid'][Math.floor(n / 4)]
  const slug = name.toLowerCase().replaceAll(' ', '-')
  const layers = []
  const add = (kind, x, y, slot, data) => layers.push({ id: slug + '-' + layers.length, kind, x, y, slot, ...data })
  const r = (x, y, w, h, c, a = 0) => add('rect', x, y, c, { w, h, angle: a })
  const o = (x, y, radius, c) => add('circle', x, y, c, { radius })
  const t = (x, y, text, size, slot = 1, family = SANS, weight = 800) =>
    add('text', x, y, slot, { text, size, family, weight })
  const repeat = (k, fn) => Array.from({ length: k }, (_, i) => fn(i))

  switch (n) {
    // 01 Helvetica Study
    case 0:
      t(28, 344, 'Aa', 316, 1, SANS, 800)
      o(536, 316, 26, 2)
      r(300, 404, 528, 10, 1)
      t(34, 536, 'Grotesk', 108, 1, SANS, 700)
      t(36, 598, 'THE SHAPE OF A LETTER', 20, 1, MONO, 500)
      break
    // 02 Loud
    case 1:
      repeat(4, i => t(26, 224 + i * 156, 'LOUD', 172, i === 2 ? 2 : 1, DISPLAY, 900))
      break
    // 03 Editorial
    case 2:
      o(418, 304, 144, 2)
      t(36, 286, 'The', 142, 1, SERIF, 400)
      t(34, 430, 'Art of', 154, 1, SERIF, 400)
      t(36, 566, 'Pause', 148, 1, SERIF, 400)
      r(96, 632, 120, 3, 1)
      break
    // 04 Compression
    case 3:
      repeat(6, i => t(24, 218 + 96 * i, 'PRESS', 146, i % 2 ? 1 : 2, DISPLAY, 900))
      break
    // 05 Bauhaus 23
    case 4:
      o(204, 268, 152, 2)
      r(420, 384, 128, 540, 3)
      r(280, 464, 504, 72, 1, -37)
      o(200, 612, 62, 1)
      break
    // 06 Orbital
    case 5:
      repeat(9, i => o(300, 400, 272 - i * 28, i % 2 ? 0 : 1))
      o(448, 234, 64, 2)
      o(136, 534, 38, 3)
      break
    // 07 Equilibrium
    case 6:
      o(172, 288, 112, 2)
      o(452, 366, 70, 3)
      r(300, 432, 536, 24, 1, 8)
      r(300, 560, 186, 186, 1, 45)
      break
    // 08 Playground
    case 7:
      repeat(12, i => {
        const x = 126 + (i % 3) * 174
        const y = 196 + Math.floor(i / 3) * 142
        if (i % 2) o(x, y, 60, (i % 3) + 1)
        else r(x, y, 108, 108, (i % 3) + 1, 15 * i)
      })
      break
    // 09 Afterglow
    case 8:
      repeat(8, i => o(300, 398 + 18 * i, 278 - 32 * i, [1, 2, 3, 0][i % 4]))
      break
    // 10 Chromatic
    case 9:
      repeat(16, i => o(96 + (i % 4) * 136, 196 + Math.floor(i / 4) * 136, 78, 1 + ((i + Math.floor(i / 4)) % 3)))
      break
    // 11 Daybreak
    case 10:
      repeat(7, i => {
        const w = 260 - i * 35
        o(300, 386, w, [1, 2, 3, 0][i % 4])
        r(300, 536, w * 2, 300, [1, 2, 3, 0][i % 4])
      })
      break
    // 12 Spectrum
    case 11:
      repeat(23, i => r(300, 400, 536, 44, 1 + (i % 3), Math.round((i * 180) / 23 * 10) / 10))
      o(300, 400, 96, 0)
      break
    // 13 Swiss Order
    case 12:
      t(36, 174, 'Swiss', 102, 1, SANS, 800)
      t(36, 270, 'Order', 102, 1, SANS, 800)
      o(392, 470, 168, 2)
      r(300, 672, 528, 6, 1)
      break
    // 14 Modular
    case 13:
      repeat(9, i => r(120 + (i % 3) * 180, 200 + Math.floor(i / 3) * 180, 166, 166, (i % 3) + 1))
      t(54, 240, 'M', 98, 0, SANS, 800)
      t(232, 424, '09', 86, 0, SANS, 800)
      break
    // 15 Offset
    case 14:
      r(196, 224, 308, 230, 3)
      r(406, 476, 308, 240, 2)
      t(44, 378, 'Off', 150, 1, DISPLAY, 800)
      t(208, 624, 'set', 156, 1, DISPLAY, 800)
      break
    // 16 Exhibition
    case 15:
      t(36, 176, 'Objects', 112, 1, DISPLAY, 800)
      repeat(7, i => r(72 + i * 76, 414, 62, Math.round(350 - 42 * Math.sin(i)), i % 2 ? 2 : 3))
      t(344, 686, '01—16', 62, 1, MONO, 600)
      break
  }

  t(36, 50, 'PL   /   ' + String(n + 1).padStart(2, '0'), 14, 1, MONO, 500)
  t(36, 766, name.toUpperCase(), 14, 1, MONO, 500)

  return {
    name,
    slug,
    route,
    url: '/' + route + '?preset=' + slug,
    palette: palettes[n].split(' ').map(c => '#' + c),
    layers,
  }
})
