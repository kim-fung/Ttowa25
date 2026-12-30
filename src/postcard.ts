import { BRAND, PEN, text } from './paint'

/** What goes under the picture. Every line is already in the player's language. */
export interface Card { title: string; lines: string[]; note: string }

const [W, H, TOP] = [900, 1200, 760]

/** A picture of the store this morning, ready to save or send. `view` is drawn to fill the top. */
export async function postcard(view: CanvasImageSource & { width: number; height: number }, card: Card): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  // The picture first, because the 3D view is only there until the browser draws its next frame
  const k = Math.max(W / view.width, TOP / view.height)
  g.drawImage(view, (W - view.width * k) / 2, (TOP - view.height * k) / 2, view.width * k, view.height * k)
  const words = [card.title, card.note, ...card.lines].join('')
  await Promise.all(['Do Hyeon', 'Nanum Pen Script'].map((f) => document.fonts.load(`40px "${f}"`, words + '또와25'))).catch(() => {})
  g.fillStyle = '#fbf7ee'
  g.fillRect(0, TOP, W, H - TOP)
  g.fillStyle = BRAND.main
  g.fillRect(0, TOP, W, 12)
  text(g, card.title, 60, TOP + 78, 54, BRAND.deep, { align: 'left', max: W - 320 })
  text(g, '또와25', W - 60, TOP + 78, 62, BRAND.main, { align: 'right' })
  card.lines.forEach((line, i) => text(g, line, 60, TOP + 160 + i * 52, 36, '#1b2233', { align: 'left', max: W - 120 }))
  text(g, card.note, 60, TOP + 330, 50, '#33405c', { align: 'left', max: W - 120, font: PEN })
  text(g, 'kim-fung.github.io/Ttowa25', 60, H - 48, 28, '#586073', { align: 'left' })
  return new Promise((done) => canvas.toBlob(done, 'image/png'))
}

/** Opens the phone's own share sheet, or saves the picture where there isn't one. */
export async function send(blob: Blob, name: string) {
  const file = new File([blob], name, { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
