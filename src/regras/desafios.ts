import type { Base, Dia } from '../tipos'
import { constancia } from './constancia'
import { diaDaSemana, inicioSemana, somarDias } from './datas'
import { ativosEm, versaoEm } from './habitos'
import { diasFeitosNaSemana } from './jogo'
import { esforco } from './volta'

/** Até 3 desafios para a semana de `hoje`: primeiro os hábitos menos constantes, depois os mais leves. */
export function gerarDesafios(base: Base, hoje: Dia): { habitoId: string; alvo: number }[] {
  const restam = 7 - diaDaSemana(hoje)
  const passada = somarDias(inicioSemana(hoje), -7)
  const ativos = ativosEm(base, hoje)

  const comHistorico = ativos
    .filter((h) => h.criadoEm <= somarDias(hoje, -7))
    .map((h) => ({ h, c: constancia(base, h.id, somarDias(hoje, -28), somarDias(hoje, -1)) ?? 0 }))
    .sort((a, b) => a.c - b.c || a.h.ordem - b.h.ordem)
    .slice(0, 3)
    .map(({ h }) => {
      const v = versaoEm(base, h.id, hoje)!
      const mais = diasFeitosNaSemana(base, h.id, passada, hoje) + 1
      const alvo = v.frequencia === 'semanal' ? Math.min(mais, v.vezesPorSemana ?? 1) : Math.max(2, Math.min(mais, 7))
      return { habitoId: h.id, alvo: Math.min(alvo, restam) }
    })

  const leves = ativosEm(base, hoje, 'diaria')
    .filter((h) => !comHistorico.some((d) => d.habitoId === h.id))
    .sort((a, b) => esforco(base, a, hoje) - esforco(base, b, hoje) || a.ordem - b.ordem)
    .map((h) => ({ habitoId: h.id, alvo: Math.min(3, restam) }))

  return [...comHistorico, ...leves].slice(0, 3)
}
