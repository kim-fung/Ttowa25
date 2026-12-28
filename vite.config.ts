import { defineConfig } from 'vite'

// Relative paths so the build also works inside an itch.io zip or a GitHub Pages subfolder.
export default defineConfig({ base: './', build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 } })
