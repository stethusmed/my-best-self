// Exporta o broto do widget em PNG e o embute em public/MyBestSelf.js. Uso: node scripts/widget.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const raiz = new URL('../', import.meta.url)
const navegador = await chromium.launch()
const pagina = await navegador.newPage({ viewport: { width: 82, height: 110 }, deviceScaleFactor: 3 })
const broto = {}
for (const estado of ['espera', 'andamento', 'meta']) {
  const svg = readFileSync(new URL(`widget/broto-${estado}.svg`, raiz), 'utf8')
  await pagina.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`)
  const png = await pagina.screenshot({ omitBackground: true })
  writeFileSync(new URL(`widget/broto-${estado}.png`, raiz), png)
  broto[estado] = png.toString('base64')
}
await navegador.close()

const destino = new URL('public/MyBestSelf.js', raiz)
const script = readFileSync(destino, 'utf8')
if (!/^const BROTO = .*$/m.test(script)) throw new Error('Não achei a linha "const BROTO" em public/MyBestSelf.js')
writeFileSync(destino, script.replace(/^const BROTO = .*$/m, `const BROTO = ${JSON.stringify(broto)}`))
