import { formatearPesos } from '../../utils/formato.js'

const describirMetodoPago = (pedido) => {
  const metodo = String(pedido?.metodoPago || '').toLowerCase()
  const sub = String(pedido?.subMetodoPago || '').toLowerCase()

  if (metodo === 'pagar_ahora' || sub.includes('webpay')) {
    const detalleSub = sub || 'webpay'
    return `Pago en Línea (Webpay) (${detalleSub})`
  }
  if (metodo === 'repartidor') {
    const detalleSub = sub === 'tarjeta' ? 'tarjeta' : 'efectivo'
    return `Pago al Repartidor (${detalleSub})`
  }
  return metodo ? `Pago (${metodo})` : 'Pago al Repartidor (efectivo)'
}

export function DetallePedidoSeguimiento({ pedido }) {
  if (!pedido) return null

  const items = Array.isArray(pedido.items) ? pedido.items : []
  const esPagado = String(pedido.estadoPago || '').toLowerCase() === 'pagado'

  return (
    <section className="flex h-full flex-col rounded-2xl border border-white/15 bg-[#0d2e4f]/85 p-5 text-white shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2.5 border-b border-white/15 pb-3.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#00A8E8]/35 bg-[#00A8E8]/15 text-[#00A8E8]"
          aria-hidden="true"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h2 className="m-0 text-base font-extrabold text-white">
          Detalle del Pedido
        </h2>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {items.length > 0 ? (
          items.map((item, idx) => {
            const nombre = item.producto?.nombre || 'Producto El Volcán'
            const cantidad = Number(item.cantidad ?? 1)
            const subtotal =
              Number(item.subtotal) ||
              Number(item.producto?.precio ?? 0) * cantidad

            return (
              <div
                key={`${item.producto?.codigo || nombre}-${idx}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm"
              >
                <span className="text-white/90">
                  <strong className="font-bold text-[#00A8E8]">
                    {cantidad}x
                  </strong>{' '}
                  {nombre}
                </span>
                <span className="shrink-0 font-bold text-white">
                  {formatearPesos(subtotal)}
                </span>
              </div>
            )
          })
        ) : (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm">
            <span className="text-white/90">
              {pedido.detalle || 'Pedido de gas licuado'}
            </span>
            <span className="shrink-0 font-bold text-white">
              {formatearPesos(pedido.total)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-auto pt-4">
        <div className="rounded-xl border border-[#00A8E8]/30 bg-[#00A8E8]/10 px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-white/80">
              TOTAL:
            </span>
            <strong className="text-2xl font-extrabold text-[#00A8E8]">
              {formatearPesos(pedido.total)}
            </strong>
          </div>

          <p className="m-0 mt-2 text-xs text-white/75">
            Método: {describirMetodoPago(pedido)} •{' '}
            <strong
              className={
                esPagado
                  ? 'font-bold text-emerald-400'
                  : 'font-bold text-amber-300'
              }
            >
              {esPagado ? 'Pagado' : 'Pendiente'}
            </strong>
          </p>
        </div>
      </div>
    </section>
  )
}

export default DetallePedidoSeguimiento
