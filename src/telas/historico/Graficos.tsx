import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { porDiaDaSemana } from '../../regras/constancia'
import { paraData } from '../../regras/datas'
import type { Jogo } from '../../regras/jogo'
import { serieBemEstar, xpPorSemana } from '../../regras/series'
import type { Base, BemEstar, Dia } from '../../tipos'
import { Cartao } from '../../ui/Cartao'
import { horas, numero } from '../hoje/valor'

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const NOMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const curta = (d: string) => { const [, m, x] = d.split('-'); return `${x}/${m}` }
const pct = (n: number) => `${Math.round(n * 100)}%`
const media = (ns: (number | undefined)[]) => { const v = ns.filter((n) => n !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined }

const eixo = { stroke: 'var(--contorno)', tick: { fill: 'var(--texto-suave)', fontSize: 12 }, tickLine: false, axisLine: false } as const
const dica = {
  contentStyle: { background: 'var(--cartao)', border: '1px solid var(--borda)', borderRadius: 12, fontSize: 14, color: 'var(--texto)' },
  itemStyle: { color: 'var(--texto)' }, labelStyle: { color: 'var(--texto-suave)' }, isAnimationActive: false,
} as const
const grade = <CartesianGrid vertical={false} stroke="var(--trilho)" />

function Quadro({ titulo, resumo, legenda, cabecalho, linhas, children }: { titulo: string; resumo: string; legenda?: [string, string][]; cabecalho: string[]; linhas: string[][]; children: ReactNode }) {
  return (
    <Cartao className="pilha">
      <h3>{titulo}</h3>
      <p className="pequeno suave">{resumo}</p>
      {legenda && <ul className="legenda">{legenda.map(([nome, cor]) => <li key={nome}><i style={{ background: cor }} />{nome}</li>)}</ul>}
      <div className="grafico" aria-hidden="true"><ResponsiveContainer width="100%" height="100%">{children as never}</ResponsiveContainer></div>
      <details>
        <summary>Ver em tabela</summary>
        <div className="rolavel"><table><thead><tr>{cabecalho.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{linhas.map((l) => <tr key={l[0]}>{l.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
      </details>
    </Cartao>
  )
}

export default function Graficos({ base, jogo, bemEstar, de, ate }: { base: Base; jogo: Jogo; bemEstar: BemEstar[]; de: Dia; ate: Dia }) {
  const semana = porDiaDaSemana(base, de, ate).map((v, i) => ({ nome: DIAS[i], valor: v }))
  const comDado = semana.map((s, i) => ({ ...s, i })).filter((s) => s.valor !== null)
  const melhor = comDado.reduce<typeof comDado[number] | undefined>((a, b) => (!a || b.valor! > a.valor! ? b : a), undefined)
  const xp = xpPorSemana({ dias: jogo.dias.filter((d) => d.dia >= de) })
  const pontos = serieBemEstar(base, bemEstar, de, jogo.hoje.dia).map((p) => ({ ...p, sono: p.sonoMin && p.sonoMin / 60 }))
  const sono = media(pontos.map((p) => p.sonoMin))
  const [humor, energia] = [media(pontos.map((p) => p.humor)), media(pontos.map((p) => p.energia))]
  const poucos = pontos.length <= 31
  const linha = { type: 'linear', strokeWidth: 2, connectNulls: false, isAnimationActive: false, activeDot: { r: 5 }, dot: poucos ? { r: 4, strokeWidth: 2, stroke: 'var(--cartao)' } : { r: 2 } } as const
  const completa = (d: unknown) => paraData(String(d)).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })

  return <>
    <Quadro titulo="Por dia da semana" cabecalho={['Dia', 'Hábitos cumpridos']} linhas={semana.map((s) => [s.nome, s.valor === null ? 'sem dados' : pct(s.valor)])}
      resumo={melhor?.valor ? `Seu dia mais constante é ${NOMES[melhor.i]}: ${pct(melhor.valor)} dos hábitos diários.` : 'Ainda não há dados neste período.'}>
      <BarChart data={semana} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
        <XAxis dataKey="nome" {...eixo} /><YAxis hide domain={[0, 1]} />
        <Tooltip {...dica} cursor={{ fill: 'var(--superficie)' }} formatter={(v) => [pct(Number(v)), 'Cumpridos']} />
        <Bar dataKey="valor" fill="var(--grafico-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
          <LabelList dataKey="valor" position="top" fill="var(--texto)" fontSize={12} formatter={(v) => (v === null || v === undefined ? '' : pct(Number(v)))} />
        </Bar>
      </BarChart>
    </Quadro>

    <Quadro titulo="XP por semana" cabecalho={['Semana de', 'XP']} linhas={xp.map((x) => [curta(x.semana), numero(x.xp)])}
      resumo={`Nesta semana, ${numero(xp.at(-1)?.xp ?? 0)} XP dos hábitos. A média do período é ${numero(Math.round(media(xp.map((x) => x.xp)) ?? 0))}.`}>
      <BarChart data={xp} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        {grade}<XAxis dataKey="semana" tickFormatter={curta} {...eixo} minTickGap={16} /><YAxis width={40} {...eixo} />
        <Tooltip {...dica} cursor={{ fill: 'var(--superficie)' }} labelFormatter={(d) => `Semana de ${curta(String(d))}`} formatter={(v) => [numero(Number(v)), 'XP']} />
        <Bar dataKey="xp" fill="var(--grafico-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </Quadro>

    {sono !== undefined && (
      <Quadro titulo="Sono" resumo={`Média de ${horas(sono)} por noite registrada.`} cabecalho={['Dia', 'Sono']} linhas={pontos.filter((p) => p.sonoMin).map((p) => [curta(p.dia), horas(p.sonoMin!)])}>
        <LineChart data={pontos} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          {grade}<XAxis dataKey="dia" tickFormatter={curta} {...eixo} minTickGap={24} /><YAxis width={32} {...eixo} allowDecimals={false} domain={[0, (m: number) => Math.max(9, Math.ceil(m))]} tickFormatter={(v) => `${v}h`} />
          <Tooltip {...dica} labelFormatter={completa} formatter={(v) => [horas(Number(v) * 60), 'Sono']} />
          <Line dataKey="sono" stroke="var(--grafico-1)" fill="var(--grafico-1)" {...linha} />
        </LineChart>
      </Quadro>
    )}
    {(humor !== undefined || energia !== undefined) && (
      <Quadro titulo="Humor e energia" legenda={[['Humor', 'var(--grafico-1)'], ['Energia', 'var(--grafico-2)']]}
        resumo={`Médias de 1 a 5: ${[humor && `humor ${numero(Math.round(humor * 10) / 10)}`, energia && `energia ${numero(Math.round(energia * 10) / 10)}`].filter(Boolean).join(' e ')}.`}
        cabecalho={['Dia', 'Humor', 'Energia']} linhas={pontos.filter((p) => p.humor || p.energia).map((p) => [curta(p.dia), String(p.humor ?? '–'), String(p.energia ?? '–')])}>
        <LineChart data={pontos} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          {grade}<XAxis dataKey="dia" tickFormatter={curta} {...eixo} minTickGap={24} /><YAxis width={20} {...eixo} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
          <Tooltip {...dica} labelFormatter={completa} />
          <Line name="Humor" dataKey="humor" stroke="var(--grafico-1)" fill="var(--grafico-1)" {...linha} />
          <Line name="Energia" dataKey="energia" stroke="var(--grafico-2)" fill="var(--grafico-2)" {...linha} />
        </LineChart>
      </Quadro>
    )}
  </>
}
