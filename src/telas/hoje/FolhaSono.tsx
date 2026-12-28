import { useState } from 'react'
import { registrarSono } from '../../dados/operacoes'
import { usarSalvar } from '../../estado/usarSalvar'
import { duracaoSono } from '../../regras/datas'
import type { Dia, Habito } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Folha } from '../../ui/Folha'
import { horas } from './valor'

export const SONO_SUSPEITO = 16 * 60

export function CamposSono({ dormiu, acordou, mudar }: { dormiu: string; acordou: string; mudar(dormiu: string, acordou: string): void }) {
  const min = dormiu && acordou ? duracaoSono(dormiu, acordou) : undefined
  return (
    <div className="pilha">
      <div className="linha">
        <label className="campo cresce">Dormi às<input type="time" value={dormiu} onChange={(e) => mudar(e.target.value, acordou)} /></label>
        <label className="campo cresce">Acordei às<input type="time" value={acordou} onChange={(e) => mudar(dormiu, e.target.value)} /></label>
      </div>
      {min && <p className="mono suave">{horas(min)} de sono</p>}
      {min === null && <p className="erro">As duas horas estão iguais.</p>}
    </div>
  )
}

export function FolhaSono({ habito, dia, aoLimpar, aoFechar }: { habito: Habito; dia: Dia; aoLimpar?(): Promise<boolean>; aoFechar(): void }) {
  const [[dormiu, acordou], setHoras] = useState(['', ''])
  const [confirmar, setConfirmar] = useState(false)
  const salvar = usarSalvar()
  const min = dormiu && acordou ? duracaoSono(dormiu, acordou) : null
  const gravar = async () => {
    if (min! > SONO_SUSPEITO && !confirmar) return setConfirmar(true)
    if (await salvar(() => registrarSono(habito.id, dia, dormiu, acordou), `Sono: ${horas(min!)}`)) aoFechar()
  }
  return (
    <Folha aberta titulo={habito.nome} aoFechar={aoFechar}>
      <CamposSono dormiu={dormiu} acordou={acordou} mudar={(d, a) => { setHoras([d, a]); setConfirmar(false) }} />
      {confirmar && <p className="erro" role="alert">Foram mesmo {horas(min!)} de sono?</p>}
      <Botao disabled={!min} onClick={gravar}>{confirmar ? 'Sim, salvar' : 'Salvar'}</Botao>
      {aoLimpar && <Botao variante="texto" onClick={async () => { if (await aoLimpar()) aoFechar() }}>Limpar este dia</Botao>}
    </Folha>
  )
}
