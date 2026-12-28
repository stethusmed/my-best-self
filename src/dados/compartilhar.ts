export type ResultadoEnvio = 'compartilhado' | 'baixado' | 'cancelado' | 'falhou'

/** Precisa ser chamada direto do toque, com o conteúdo já pronto: o iOS não aceita esperar antes de compartilhar. */
export async function compartilharArquivo(nome: string, conteudo: string, mime: string): Promise<ResultadoEnvio> {
  try {
    const files = [new File([conteudo], nome, { type: mime })]
    if (navigator.canShare?.({ files })) {
      await navigator.share({ files })
      return 'compartilhado'
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelado'
  }
  try {
    const url = URL.createObjectURL(new Blob([conteudo], { type: mime }))
    const a = document.createElement('a')
    a.href = url
    a.download = nome
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return 'baixado'
  } catch {
    return 'falhou'
  }
}
