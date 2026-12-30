import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Signs and packaging are painted onto textures once, so their letters must be loaded first.
// This collects every character the 3D code can paint, to request exactly those font files.
const painted = readdirSync('src').filter((f) => /^(board|counter|data|decor|materials|packs|stock|store|street|world)\.ts$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8')).join('')
const glyphs = [...new Set(painted)].filter((c) => c > ' ').sort().join('')

export default defineConfig({
  // Relative links, so the build works from any folder: GitHub Pages, itch.io or a plain web host
  base: './',
  define: { __GLYPHS__: JSON.stringify(glyphs) },
  // Inlined fonts would make every visitor download all of them up front.
  build: { chunkSizeWarningLimit: 900, assetsInlineLimit: 0 },
})
