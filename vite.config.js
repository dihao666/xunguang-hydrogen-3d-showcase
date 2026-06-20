import { defineConfig } from 'vite'

const base = '/xunguang-hydrogen-3d-showcase/'

export default defineConfig({
  base,
  plugins: [{
    name: 'rewrite-public-asset-paths-for-pages',
    transform(code, id) {
      if (!id.endsWith('/src/main.js')) return null
      return code.replaceAll("'/assets/", `'${base}assets/`)
    },
  }],
})
