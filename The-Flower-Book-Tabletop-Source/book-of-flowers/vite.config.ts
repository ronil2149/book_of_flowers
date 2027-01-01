import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const docs = ['LICENSE','notices/Three.txt','notices/GSAP.txt','notices/Jost.txt','notices/Cormorant-Garamond.txt']
const credits = docs.map(file => file + '\n\n' + readFileSync(file,'utf8')).join('\n\n')

export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'embed-notices',
      transformIndexHtml(html) {
        return html.replace('</body>', '<script type="text/plain" id="notices">' + credits + '</script>\n</body>')
      },
    },
  ],
  build: { target: 'es2022', assetsInlineLimit: 5000000 },
})
