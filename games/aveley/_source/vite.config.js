import { defineConfig } from 'vite'

// The offline export embeds one script. On Pages, cache Three separately
// so changes to gameplay don't invalidate the engine download.
export default defineConfig({
  build: {
    modulePreload: process.env.VITE_DISTRICT ? false : { polyfill: false },
    rollupOptions: {
      output: process.env.VITE_DISTRICT
        ? { inlineDynamicImports: true }
        : { manualChunks: { three: ['three'] } },
    },
  },
})
