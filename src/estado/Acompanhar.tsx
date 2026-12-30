import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useRef, useState } from 'react'
import { db, gravarConfig, lerConfig } from '../dados/banco'
import { conquistasNovas, descrever, vinculosValidos } from '../regras/conquistas'
import { inicioSemana } from '../regras/datas'
import { gerarDesafios } from '../regras/desafios'
import type { Jogo } from '../regras/jogo'
import { Celebracao } from '../telas/hoje/Celebracao'
import type { Base, Dia } from '../tipos'
import { Comemoracao, type ItemComemoracao } from '../ui/Comemoracao'
import { usarHoje } from './usarHoje'
import { usarJogo } from './usarJogo'

const SEM_ITENS: ItemComemoracao[] = []

async function criarDesafios(base: Base, hoje: Dia) {
  const semana = inicioSemana(hoje)
  if (!base.habitos.length || base.desafios.some((d) => d.semana === semana)) return
  await db.transaction('rw', db.desafios, async () => {
    if (await db.desafios.where({ semana }).count()) return
    await db.desafios.bulkAdd(gerarDesafios(base, hoje).map((d) => ({ ...d, id: `${semana}-${d.habitoId}`, semana })))
  })
}

/** Grava as conquistas novas e devolve só as que esta chamada gravou. */
function gravarConquistas(jogo: Jogo, base: Base, hoje: Dia): Promise<string[]> {
  return db.transaction('rw', [db.conquistas, db.revisoes, db.focos, db.livros, db.config], async () => {
    const ganhas = (await db.conquistas.toArray()).map((c) => c.id)
    const focoLivre = (await db.focos.toArray()).reduce((s, f) => s + f.minutos, 0)
    const focoHabitos = base.registros.reduce((s, r) => s + (r.origem === 'timer' ? r.valor : 0), 0)
    const novas = conquistasNovas({
      jogo, base, hoje, ganhas, vinculos: vinculosValidos(await lerConfig('vinculos')), minutosFoco: focoLivre + focoHabitos,
      revisoes: await db.revisoes.count(), livrosLidos: await db.livros.filter((l) => l.estado === 'lido').count(),
    })
    await db.conquistas.bulkAdd(novas.map((id) => ({ id, dia: hoje })))
    return novas
  })
}

/** Fica montado uma vez no app: cria os desafios da semana, grava conquistas e comemora. */
export function Acompanhar() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  // Revisões, focos, livros e vínculos não fazem parte da base, mas também rendem conquistas.
  const outros = useLiveQuery(async () => `${await db.revisoes.count()}-${await db.focos.count()}-${await db.livros.filter((l) => l.estado === 'lido').count()}-${JSON.stringify(await lerConfig('vinculos'))}`)
  const anterior = useRef<Jogo>(undefined)
  const [itens, setItens] = useState<ItemComemoracao[]>([])
  const [celebrando, setCelebrando] = useState<{ dia: Dia; segunda: boolean } | null>(null)
  const fechar = useCallback(() => setItens([]), [])

  useEffect(() => {
    if (!dados || outros === undefined) return
    const { base, jogo } = dados
    const antes = anterior.current
    anterior.current = jogo
    ;(async () => {
      const novos: ItemComemoracao[] = []
      if (jogo.hoje.situacao === 'meta') {
        const jaMeta = (await lerConfig<Dia>('celebradoEm')) === hoje
        const faltaJardim = jogo.hoje.cumpridos === jogo.hoje.total && (await lerConfig<Dia>('jardimEm')) !== hoje
        if (!jaMeta) await gravarConfig('celebradoEm', hoje)
        if (faltaJardim) await gravarConfig('jardimEm', hoje)
        // Se a tela ainda está aberta, ela só se atualiza.
        if (!jaMeta || faltaJardim) setCelebrando((c) => (c?.dia === hoje ? c : { dia: hoje, segunda: jaMeta }))
      }
      if (antes && jogo.nivel > antes.nivel) novos.push({ titulo: `Você chegou ao nível ${jogo.nivel}`, texto: 'Um passo de cada vez' })
      await criarDesafios(base, hoje)
      for (const id of await gravarConquistas(jogo, base, hoje)) {
        novos.push(descrever(id))
      }
      if (novos.length) setItens((x) => [...x.filter((a) => !novos.some((b) => b.titulo === a.titulo)), ...novos])
    })().catch(() => { /* Sem comemoração agora; a próxima mudança tenta de novo. */ })
  }, [dados, outros, hoje])

  // Se o registro for desfeito ou o dia virar, a tela sai sozinha.
  const celebracao = celebrando?.dia === hoje && dados?.jogo.hoje.situacao === 'meta'
  return <>
    {celebracao && <Celebracao jogo={dados.jogo} segunda={celebrando.segunda} aoFechar={() => setCelebrando(null)} />}
    {/* As conquistas esperam a tela cheia fechar, senão sumiriam atrás dela. */}
    <Comemoracao itens={celebracao ? SEM_ITENS : itens} aoFechar={fechar} />
  </>
}
