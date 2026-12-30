// Gera src/ui/icones.ts a partir dos Material Symbols. Uso: node scripts/icones.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const nomes = `today route calendar_month spa tune wb_twilight wb_sunny bedtime all_inclusive keyboard_arrow_down keyboard_arrow_up
check check_circle add_circle schedule local_fire_department shield dark_mode light_mode pause_circle timer close
hourglass_top edit_note sentiment_satisfied menu_book date_range auto_stories trophy favorite star lock
chevron_right chevron_left swap_horiz arrow_upward arrow_downward ios_share add_box content_copy undo play_arrow
pause stop add delete event_repeat info eco celebration
palette settings accessibility_new face face_6 eyeglasses styler checkroom wallpaper arrow_back`.split(/\s+/)
const linhas = nomes.map((n) => {
  const svg = readFileSync(new URL(`../node_modules/@material-symbols/svg-400/rounded/${n}.svg`, import.meta.url), 'utf8')
  return `  ${n}: '${/ d="([^"]+)"/.exec(svg)[1]}',`
})
writeFileSync(new URL('../src/ui/icones.ts', import.meta.url), `// Gerado por scripts/icones.mjs (Material Symbols, Apache 2.0).\nexport const icones = {\n${linhas.join('\n')}\n}\n`)
