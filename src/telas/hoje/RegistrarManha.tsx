import { useState } from 'react'
import { db } from '../../dados/banco'
import { registrarNivel, registrarSono, type Desfazer } from '../../dados/operacoes'
import { usarSalvar } from '../../estado/usarSalvar'
import { duracaoSono } from '../../regras/datas'
import { versaoEm } from '../../regras/habitos'
import type { Base, Dia, Habito } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Folha } from '../../ui/Folha'
import { CamposSono, SONO_SUSPEITO } from './FolhaSono'
import { formatarValor } from './valor'

type Escolha = 'minima' | 'completa'

export function RegistrarManha({ habitos, base, dia, aoFechar }: { habitos: Habito[]; base: Base; dia: Dia; aoFechar(): void }) {
  const [escolhas, setEscolhas] = useState<Record<string, Escolha | undefined>>({})
  const [sono, setSono] = useState(['', ''])
  const salvar = usarSalvar()
  const doSono = habitos.find((h) => h.tipo === 'sono')
  const outros = habitos.filter((h) => h.tipo !== 'sono')
  const min = sono[0] && sono[1] ? duracaoSono(sono[0], sono[1]) : undefined
  const marcados = outros.filter((h) => escolhas[h.id])
  const sonoRuim = min === null || (min ?? 0) > SONO_SUSPEITO

  const gravar = () => salvar(() => db.transaction('rw', db.registros, db.habitos, db.versoesHabito, async () => {
    const desfazer: (Desfazer | null)[] = []
    for (const h of marcados) desfazer.push(await registrarNivel(h.id, dia, escolhas[h.id]!))
    if (doSono && min) desfazer.push(await registrarSono(doSono.id, dia, sono[0], sono[1]))
    return async () => { for (const d of desfazer) await d?.() }
  }), 'Manhã registrada')

  return (
    <Folha aberta titulo="Registrar a manhã" aoFechar={aoFechar}>
      <p className="pequeno suave">Marque só o que aconteceu. O resto fica como está.</p>
      {doSono && <CamposSono dormiu={sono[0]} acordou={sono[1]} mudar={(d, a) => setSono([d, a])} />}
      {(min ?? 0) > SONO_SUSPEITO && <p className="erro">Confira as horas: passou de 16 horas de sono.</p>}
      {outros.map((h) => {
        const v = versaoEm(base, h.id, dia)!
        const opcoes: [Escolha, string][] = v.metaMinima < v.meta ? [['minima', 'Mínima'], ['completa', 'Completa']] : [['completa', 'Feito']]
        return (
          <div key={h.id} role="group" aria-label={h.nome} className="pilha">
            <div className="linha entre"><h3>{h.nome}</h3>
              {h.tipo !== 'check' && <span className="mono suave">{v.metaMinima < v.meta && `${formatarValor(h, v.metaMinima)} · `}{formatarValor(h, v.meta)}</span>}</div>
            <div className="segmentos">
              {opcoes.map(([o, rotulo]) => (
                <button key={o} type="button" aria-pressed={escolhas[h.id] === o} onClick={() => setEscolhas({ ...escolhas, [h.id]: escolhas[h.id] === o ? undefined : o })}>{rotulo}</button>
              ))}
            </div>
          </div>
        )
      })}
      <Botao disabled={sonoRuim || (!marcados.length && !min)} onClick={async () => { if (await gravar()) aoFechar() }}>Salvar</Botao>
    </Folha>
  )
}
