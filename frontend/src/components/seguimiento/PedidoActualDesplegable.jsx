import { useState } from 'react'
import { TarjetaRepartidorSeguimiento } from './TarjetaRepartidorSeguimiento.jsx'
import { DetallePedidoSeguimiento } from './DetallePedidoSeguimiento.jsx'
import { HistorialPedidoSeguimiento } from './HistorialPedidoSeguimiento.jsx'
import { InsigniaEstado } from '../ui/InsigniaEstado.jsx'

export function PedidoActualDesplegable({
  pedido,
  repartidores = [],
  abiertoInicial = true,
}) {
  const [abierto, setAbierto] = useState(abiertoInicial)

  if (!pedido) return null

  return (
    <section
      aria-labelledby="titulo-pedido-actual"
      className="overflow-hidden rounded-2xl border border-white/15 bg-[#0A2540]/90 shadow-2xl backdrop-blur-md"
    >
      <h2 id="titulo-pedido-actual" className="m-0">
        <button
          type="button"
          onClick={() => setAbierto((prev) => !prev)}
          aria-expanded={abierto}
          aria-controls="panel-pedido-actual"
          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00A8E8] sm:px-6 sm:py-5"
        >
          <span className="block">
            <span className="block text-lg font-extrabold text-white">
              Información del pedido actual
            </span>
            <span className="mt-0.5 block text-xs font-normal text-white/70">
              Repartidor asignado, detalle e historial en vivo del pedido seleccionado
            </span>
          </span>

          <span className="flex items-center gap-2.5">
            {pedido.estado && (
              <InsigniaEstado estado={pedido.estado} className="mr-0" />
            )}
            {pedido.codigo && (
              <span className="rounded-full border border-[#00A8E8]/35 bg-[#00A8E8]/15 px-3 py-1 text-xs font-bold text-[#00A8E8]">
                {`Código ${pedido.codigo}`}
              </span>
            )}
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/80 transition"
            >
              <svg
                className={`h-4 w-4 transition-transform duration-200 ${
                  abierto ? 'rotate-180' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </span>
          </span>
        </button>
      </h2>

      {abierto && (
        <div
          id="panel-pedido-actual"
          className="border-t border-white/15 bg-[#071b30]/60 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
            <TarjetaRepartidorSeguimiento
              pedido={pedido}
              repartidores={repartidores}
            />
            <DetallePedidoSeguimiento pedido={pedido} />
            <HistorialPedidoSeguimiento pedido={pedido} />
          </div>
        </div>
      )}
    </section>
  )
}

export default PedidoActualDesplegable
