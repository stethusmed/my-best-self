export function Barra({ valor, maximo, rotulo, cor = 'indigo' }: { valor: number; maximo: number; rotulo: string; cor?: 'indigo' | 'verde' | 'amarelo' | 'laranja' }) {
  const parte = maximo > 0 ? Math.min(1, valor / maximo) : 0
  return (
    <div className="barra" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={maximo} aria-valuenow={Math.min(valor, maximo)}>
      <span className={`barra-${cor}`} style={{ transform: `scaleX(${parte})` }} />
    </div>
  )
}
