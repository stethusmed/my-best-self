export type Tema = 'automatico' | 'claro' | 'escuro'

// Fica no localStorage para valer antes da primeira pintura da tela.
export function lerTema(): Tema {
  const t = localStorage.getItem('tema')
  return t === 'claro' || t === 'escuro' ? t : 'automatico'
}

export function aplicarTema(t: Tema) {
  localStorage.setItem('tema', t)
  if (t === 'automatico') delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = t
}

export function temaVisivel(): 'claro' | 'escuro' {
  const t = lerTema()
  if (t !== 'automatico') return t
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
}
