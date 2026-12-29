import { createCanvas } from '@napi-rs/canvas'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import fs from 'node:fs'
const canvas = createCanvas(1280, 720),
  c = canvas.getContext('2d')
const ink = '#39213c',
  mint = '#12b9a9',
  pink = '#ff6984',
  gold = '#ffbf37',
  blue = '#439aff',
  violet = '#8d67dd',
  cream = '#fff9e8',
  colors = [pink, gold, mint, blue, violet]
function box(x, y, w, h, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function dot(x, y, r, color, h = r) {
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
function line(x, y, X, Y, w, color) {
  c.strokeStyle = color
  c.lineWidth = w
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function arc(x, y, r, a, b, w, color) {
  c.beginPath()
  c.arc(x, y, r, a, b)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function local(x, y, angle, fn) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  fn()
  c.restore()
}
function flower(x, y, r, col) {
  for (let i = 0; i < 6; i++) dot(x + r * Math.sin(i * 1.047), y + r * Math.cos(i * 1.047), r * 0.7, col)
  dot(x, y, r * 0.8, gold)
}
function child(x, dir, col, t, X, Y) {
  const skin = dir === 1 ? '#bc6744' : '#e89159',
    s = Math.sin(t)
  local(x, 450, 0, () => {
    c.scale(dir, 1)
    line(-58, 58, -119, 117 + 13 * s, 49, col)
    dot(-119, 120 + 13 * s, 26, skin)
    box(-89, -4, 178, 190, 72, col)
    for (let j = 0; j < 3; j++) box(-83, 70 + j * 32, 166, 12, 6, cream)
    dot(0, 8, 34, cream, 25)
    dot(0, -3, 23, skin)
    local(0, -115 + 6 * s, 0.09 * s + 0.15, () => {
      if (dir === 1) {
        for (let i of [-1, 1]) {
          dot(i * 95, -65, 53, ink)
          flower(i * 85, -78, 14, pink)
        }
      }
      dot(0, -16, 122, ink, 119)
      for (let i of [-1, 1]) dot(i * 106, 19, 22, skin)
      dot(4, 8, 105, skin, 104)
      for (let i = 0; i < 5; i++) dot(-80 + i * 40, -62 - Math.sin(i * 0.8) * 21, 36, ink, 40)
      for (let i of [-1, 1]) {
        dot(19 + i * 41, 18, 10, ink, Math.cos(2 * t) > 0.98 ? 2 : 15)
        if (Math.cos(2 * t) <= 0.98) dot(21 + i * 41, 12, 3, 'white')
        dot(13 + i * 65, 45, 18, '#fc8871', 10)
      }
      arc(22, 42, 21, 0.23, 2.91, 7, ink)
    })
    const dx = (X - x) * dir,
      dy = Y - 450
    line(51, 50, dx, dy, 48, skin)
    line(51, 50, 51 + (dx - 51) * 0.53, 50 + (dy - 50) * 0.53, 63, col)
    dot(dx, dy, 30, skin)
    dot(dx - 8, dy - 19, 14, skin)
  })
}
for (let scene = 0; scene < 3; scene++) {
  const base = 'public/wings/story' + scene
  const proc = spawn(
    ffmpeg.path,
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      '1280x720',
      '-r',
      '24',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'veryfast',
      '-crf',
      '19',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      base + '.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  for (let f = 0; f < 192; f++) {
    const t = (f * Math.PI) / 96,
      s = Math.sin(t),
      u = Math.cos(t)
    box(0, 0, 1280, 720, 0, ['#ffe9ba', '#cff5eb', '#e3ddff'][scene])
    for (let i = 0; i < 10; i++) box(i * 140, 0, 6, 720, 3, '#ffffff65')
    box(67, -28, 1146, 532, 38, 'white')
    box(84, -11, 1112, 500, 30, scene === 2 ? '#49428d' : '#83dafa')
    c.save()
    c.beginPath()
    c.rect(84, 0, 1112, 474)
    c.clip()
    for (let i = 0; i < 4; i++) {
      let x = i * 350 + 50 * s
      dot(x, 448, 270, i % 2 ? '#5ac9a5' : '#8ed986', 102)
      for (let j = -1; j <= 1; j++) dot(x + 80 + j * 46, 118 + (i % 2) * 42, 53, '#ffffffcc', j ? 28 : 49)
    }
    dot(920, 98 + 14 * u, 64, scene === 2 ? cream : gold)
    if (scene === 2) dot(945, 73 + 14 * u, 59, '#49428d')
    c.restore()
    box(0, 564, 1280, 170, 0, '#ec995d')
    box(0, 568, 1280, 123, 8, '#ffce8d')
    dot(640, 635, 475, '#cf814759', 37)
    let a = 2.99 - (1 - u) * 1.42
    if (scene === 1) {
      box(395, 40, 490, 510, 30, '#eda47c')
      box(408, 53, 464, 485, 23, cream)
      for (let i = 0; i < 5; i++) arc(640, 346, 184 - 28 * i, Math.PI, Math.PI * 2 - a, 29, colors[i])
      flower(756, 449, 23, pink)
      flower(540, 441, 31, mint)
    } else if (scene === 0) {
      for (let i = 0; i < 4; i++) {
        const x = 516 + i * 106,
          y = 533 - Math.pow(Math.sin(t + i * 0.65), 6) * 160
        local(x, y, s * 0.07, () => {
          box(-48, -50, 96, 101, 13, colors[i])
          box(-37, -40, 74, 79, 10, cream)
          dot(0, 0, 26, colors[i])
        })
      }
    } else {
      for (let i = 0; i < 5; i++) arc(640, 357 + 22 * s, 173 - 25 * i, Math.PI, Math.PI * 2, 27, colors[i])
      for (let i = -1; i <= 1; i++) dot(640 + 50 * i, 341 + 22 * s, 56, 'white', i ? 36 : 57)
    }
    child(
      280,
      1,
      pink,
      2 * t,
      scene === 1 ? 640 + 141 * Math.cos(a) : 458 + 30 * u,
      scene === 1 ? 390 - 142 * Math.sin(a) : 494 + 64 * s,
    )
    child(1000, -1, mint, 2 * t + 2, 829 - 30 * s, 473 + 74 * u)
    if (scene === 1)
      local(640 + 154 * Math.cos(a), 365 - 154 * Math.sin(a), 0.5, () => {
        box(-12, -68, 24, 134, 10, blue)
        dot(0, -70, 12, pink)
      })
    if (scene === 2)
      for (let d of [-1, 1])
        local(640, 535, d * (-0.18 + 0.06 * s), () => {
          c.scale(d, 1)
          box(-3, -74, 214, 160, 18, violet)
          box(0, -88, 201, 154, 13, cream)
          for (let j = 0; j < 4; j++) box(32, -58 + 25 * j, 142 - j * 9, 10, 5, '#ddba9c')
        })
    for (let i = 0; i < 11; i++)
      local(640 + Math.sin(i * 5.64) * 542, 135 + 69 * Math.sin(i * 1.72 + t * 2), t + i, () => {
        line(-12, 0, 12, 0, 6, cream)
        line(0, -12, 0, 12, 6, cream)
      })
    if (!f) fs.writeFileSync(base + '.jpg', canvas.toBuffer('image/jpeg', 85))
    if (!proc.stdin.write(canvas.data())) await once(proc.stdin, 'drain')
  }
  proc.stdin.end()
  if ((await once(proc, 'exit'))[0]) throw Error('Video render failed')
}
