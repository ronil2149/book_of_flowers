import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync } from 'node:fs'
import { defineConfig, normalizePath } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const docs = ['LICENSE','notices/Dancing-Script.txt','notices/Three.txt','notices/GSAP.txt','notices/Jost.txt','notices/Cormorant-Garamond.txt','notices/Noto-Naskh-Arabic.txt']
const credits = docs.map(file => file + '\n\n' + readFileSync(file,'utf8')).join('\n\n')

// Keep the personal soundtrack out of the public build and Git history.
export default defineConfig(({ mode }) => {
  const personal = mode!=='public' && existsSync(new URL('./src/media/apocalypse.mp3',import.meta.url))
  const path = personal ? './src/media/apocalypse.mp3' : './src/media/paperpiano.mp3'
  return {
    resolve: { alias: [{find:/^book-theme/, replacement:normalizePath(fileURLToPath(new URL(path,import.meta.url)))}] },
    define: { __BOOK_SONG__: JSON.stringify(personal ? 'Apocalypse' : 'Original piano') },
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
    build: { target: 'es2022', assetsInlineLimit: 20000000, outDir: mode==='public'?'public-book':'dist' },
  }
})
