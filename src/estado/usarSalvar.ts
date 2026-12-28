import { useCallback } from 'react'
import type { Desfazer } from '../dados/operacoes'
import { useAviso } from '../ui/Aviso'

const FALHA = 'Não consegui salvar. Tente de novo.'

/** Executa uma gravação e avisa o resultado. Devolve se deu certo. */
export function usarSalvar() {
  const avisar = useAviso()
  return useCallback(async (gravar: () => Promise<Desfazer | null | void>, sucesso?: string): Promise<boolean> => {
    try {
      const desfazer = await gravar()
      if (sucesso) avisar(sucesso, desfazer ? { rotulo: 'Desfazer', executar: () => { desfazer().catch(() => avisar(FALHA)) } } : undefined)
      return true
    } catch (e) {
      // Só os nossos próprios erros têm mensagem para a pessoa ler.
      avisar(e instanceof Error && e.name === 'Error' ? e.message : FALHA)
      return false
    }
  }, [avisar])
}
