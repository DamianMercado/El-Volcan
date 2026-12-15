import { formatearFechaHoraChile } from '../../service/pedidoService.js'

const construirHistorial = (pedido) => {
  if (Array.isArray(pedido?.auditoria) && pedido.auditoria.length > 0) {
    return pedido.auditoria.map((ev, idx) => ({
      id: `aud-${idx}`,
      mensaje:
        ev.mensaje || ev.descripcion || ev.evento || 'Actualización del pedido',
      fechaHora:
        ev.fechaHoraChile ||
        formatearFechaHoraChile(ev.fecha) ||
        pedido.fechaHoraChile ||
        '',
    }))
  }

  const baseHora = pedido?.fechaHoraChile || pedido?.fecha || ''
  const eventos = [
    {
      id: 'ev-registro',
      mensaje: `Pedido ${pedido.codigo} registrado por ${pedido.cliente || 'Cliente'}`,
      fechaHora: baseHora,
    },
  ]

  if (String(pedido.estadoPago || '').toLowerCase() === 'pagado') {
    eventos.push({
      id: 'ev-pago',
      mensaje: pedido.idPago
        ? `Pago ID ${pedido.idPago} confirmado`
        : 'Pago confirmado',
      fechaHora: baseHora,
    })
  }

  const estadoNorm = String(pedido.estado || '').toLowerCase()
  if (estadoNorm === 'en ruta') {
    eventos.push({
      id: 'ev-en-camino',
      mensaje: 'Estado de despacho actualizado a: en_camino',
      fechaHora: '',
    })
  } else if (estadoNorm === 'entregado') {
    eventos.push({
      id: 'ev-entregado',
      mensaje: 'Estado de despacho actualizado a: entregado',
      fechaHora: '',
    })
  } else if (estadoNorm === 'cancelada') {
    eventos.push({
      id: 'ev-cancelada',
      mensaje: 'Estado de despacho actualizado a: cancelada',
      fechaHora: '',
    })
  }

  return eventos
}

export function HistorialPedidoSeguimiento({ pedido }) {
  if (!pedido) return null

  const eventos = construirHistorial(pedido)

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
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h2 className="m-0 text-base font-extrabold text-white">
          Historial del Pedido (Hora Chile)
        </h2>
      </div>

      <ul className="mt-4 mb-0 flex list-none flex-col gap-2.5 p-0">
        {eventos.map((ev) => (
          <li
            key={ev.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm"
          >
            <span className="text-white/75">{ev.mensaje}</span>
            {ev.fechaHora && (
              <span className="shrink-0 font-mono text-xs text-white/75">
                {ev.fechaHora}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default HistorialPedidoSeguimiento
