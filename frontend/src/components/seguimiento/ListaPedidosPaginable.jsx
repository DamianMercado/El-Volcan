import { useState } from 'react'
import { InsigniaEstado } from '../ui/InsigniaEstado.jsx'
import { formatearPesos } from '../../utils/formato.js'

const obtenerVarianteEstado = (estado) => {
  const norm = String(estado || '').toLowerCase()
  if (norm === 'entregado') return 'pedido-entregado'
  if (norm === 'en ruta') return 'pedido-en-ruta'
  if (norm === 'cancelada') return 'pedido-cancelada'
  return 'pedido-pendiente'
}

const construirPaginasVisibles = (paginaActual, totalPaginas) => {
  if (totalPaginas <= 5) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1)
  }

  const paginas = new Set([1, totalPaginas, paginaActual])
  if (paginaActual > 1) paginas.add(paginaActual - 1)
  if (paginaActual < totalPaginas) paginas.add(paginaActual + 1)

  const ordenadas = Array.from(paginas).sort((a, b) => a - b)
  const resultado = []
  for (let i = 0; i < ordenadas.length; i++) {
    if (i > 0 && ordenadas[i] - ordenadas[i - 1] > 1) {
      resultado.push(`ellipsis-${i}`)
    }
    resultado.push(ordenadas[i])
  }
  return resultado
}

export function ListaPedidosPaginable({
  pedidos = [],
  pedidoSeleccionadoId = '',
  filtroEstado = 'Todos',
  busqueda = '',
  paginaActual = 1,
  tamanoPagina = 5,
  totalElementos = 0,
  totalPaginas = 1,
  alCambiarFiltro,
  alCambiarBusqueda,
  alCambiarPagina,
  alCambiarTamanoPagina,
  alSeleccionarPedido,
  abiertoInicial = false,
}) {
  const [abierto, setAbierto] = useState(abiertoInicial)
  const inicio =
    totalElementos === 0 ? 0 : (paginaActual - 1) * tamanoPagina + 1
  const fin = Math.min(paginaActual * tamanoPagina, totalElementos)
  const paginasVisibles = construirPaginasVisibles(paginaActual, totalPaginas)

  return (
    <section
      aria-labelledby="titulo-todos-mis-pedidos"
      className="overflow-hidden rounded-2xl border border-white/15 bg-[#0A2540]/90 shadow-2xl backdrop-blur-md"
    >
      <h2 id="titulo-todos-mis-pedidos" className="m-0">
        <button
          type="button"
          onClick={() => setAbierto((prev) => !prev)}
          aria-expanded={abierto}
          aria-controls="panel-todos-mis-pedidos"
          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00A8E8] sm:px-6 sm:py-5"
        >
          <span className="block">
            <span className="block text-lg font-extrabold text-white">
              Todos Mis Pedidos
            </span>
            <span className="mt-0.5 block text-xs font-normal text-white/70">
              Selecciona cualquier pedido para ver su seguimiento y detalle en vivo
            </span>
          </span>

          <span className="flex items-center gap-2.5">
            <span className="rounded-full border border-[#00A8E8]/35 bg-[#00A8E8]/15 px-3 py-1 text-xs font-bold text-[#00A8E8]">
              {totalElementos} {totalElementos === 1 ? 'pedido' : 'pedidos'}
            </span>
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
          id="panel-todos-mis-pedidos"
          className="border-t border-white/15 px-5 pb-5 pt-4 sm:px-6 sm:pb-6"
        >
          {/* Filtros y búsqueda */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => alCambiarBusqueda(e.target.value)}
            placeholder="Buscar por código (EVR-001), dirección o producto..."
            aria-label="Buscar pedidos"
            className="w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-sm text-white placeholder-white/45 transition focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            id="filtro-estado-seguimiento"
            aria-label="Filtrar pedidos por estado"
            value={filtroEstado}
            onChange={(e) => alCambiarFiltro(e.target.value)}
            className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25 focus:outline-none"
          >
            <option value="Todos" className="bg-[#0A2540] text-white">
              Todos los estados
            </option>
            <option value="Pendiente" className="bg-[#0A2540] text-white">
              Pendiente
            </option>
            <option value="En ruta" className="bg-[#0A2540] text-white">
              En ruta
            </option>
            <option value="Entregado" className="bg-[#0A2540] text-white">
              Entregado
            </option>
            <option value="Cancelada" className="bg-[#0A2540] text-white">
              Cancelada
            </option>
          </select>

          <select
            id="tamano-pagina-seguimiento"
            aria-label="Pedidos por página"
            value={tamanoPagina}
            onChange={(e) => alCambiarTamanoPagina(Number(e.target.value))}
            className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25 focus:outline-none"
          >
            <option value={5} className="bg-[#0A2540] text-white">
              5 por página
            </option>
            <option value={10} className="bg-[#0A2540] text-white">
              10 por página
            </option>
            <option value={20} className="bg-[#0A2540] text-white">
              20 por página
            </option>
          </select>
        </div>
      </div>

      {/* Tabla de pedidos */}
      <div
        className="mt-4 overflow-x-auto rounded-xl border border-white/15 bg-[#071b30]/45"
        style={{ minHeight: `${40 + tamanoPagina * 68}px` }}
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="h-[40px] border-b border-white/15 bg-white/5 text-[11px] font-bold uppercase tracking-wider text-[#00A8E8]">
              <th className="px-3.5 py-3">Pedido</th>
              <th className="px-3.5 py-3">Detalle y Dirección</th>
              <th className="px-3.5 py-3">Total</th>
              <th className="px-3.5 py-3">Estado</th>
              <th className="px-3.5 py-3 text-right">Seguimiento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {pedidos.map((pedido) => {
              const seleccionado =
                String(pedido.id) === String(pedidoSeleccionadoId)
              const esPagado =
                String(pedido.estadoPago || '').toLowerCase() === 'pagado'

              return (
                <tr
                  key={pedido.id}
                  onClick={() => alSeleccionarPedido(pedido)}
                  className={`h-[68px] cursor-pointer transition ${
                    seleccionado
                      ? 'bg-[#00A8E8]/15'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <td className="px-3.5 py-3 align-top whitespace-nowrap">
                    <div className="font-extrabold text-white">
                      #{pedido.codigo}
                    </div>
                    <div className="mt-0.5 text-[11px] text-white/55">
                      {pedido.fechaHoraChile || pedido.fecha}
                    </div>
                  </td>

                  <td className="px-3.5 py-3 align-top">
                    <div className="font-medium text-white/95">
                      {pedido.detalle ||
                        (pedido.items?.length > 0
                          ? pedido.items
                              .map(
                                (it) =>
                                  `${it.cantidad}x ${it.producto?.nombre || 'Producto'}`
                              )
                              .join(', ')
                          : 'Pedido de gas')}
                    </div>
                    <div className="mt-0.5 text-xs text-white/65">
                      {pedido.direccion}
                      {pedido.comuna &&
                      !String(pedido.direccion || '')
                        .toLowerCase()
                        .includes(String(pedido.comuna).toLowerCase())
                        ? `, ${pedido.comuna}`
                        : ''}
                    </div>
                  </td>

                  <td className="px-3.5 py-3 align-top whitespace-nowrap">
                    <div className="font-bold text-white">
                      {formatearPesos(pedido.total)}
                    </div>
                    <div
                      className={`mt-0.5 text-[11px] font-semibold ${
                        esPagado ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {esPagado ? 'Pagado' : 'Pendiente'}
                    </div>
                  </td>

                  <td className="px-3.5 py-3 align-top whitespace-nowrap">
                    <InsigniaEstado
                      variante={obtenerVarianteEstado(pedido.estado)}
                    >
                      {pedido.estado}
                    </InsigniaEstado>
                    {pedido.repartidor && (
                      <div className="mt-1 text-[11px] text-white/65">
                        {pedido.repartidor}
                      </div>
                    )}
                  </td>

                  <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        alSeleccionarPedido(pedido)
                      }}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        seleccionado
                          ? 'bg-[#FF4500] text-white shadow-sm'
                          : 'border border-[#00A8E8]/45 bg-[#00A8E8]/10 text-[#00A8E8] hover:bg-[#00A8E8]/20 hover:text-white'
                      }`}
                    >
                      {seleccionado ? 'Viendo' : 'Ver'}
                    </button>
                  </td>
                </tr>
              )
            })}

            {pedidos.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-white/65"
                >
                  No se encontraron pedidos con los filtros seleccionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Controles de Paginación */}
      <nav
        aria-label="Paginación de pedidos"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-white/70"
      >
        <span>
          Mostrando <strong className="text-white">{inicio}–{fin}</strong>{' '}
          de <strong className="text-white">{totalElementos}</strong>{' '}
          pedidos
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={paginaActual <= 1}
            onClick={() => alCambiarPagina(paginaActual - 1)}
            className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-semibold text-white transition hover:border-[#00A8E8] hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>

          {paginasVisibles.map((item) =>
            typeof item === 'string' ? (
              <span key={item} className="px-1.5 text-white/45">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === paginaActual ? 'page' : undefined}
                onClick={() => alCambiarPagina(item)}
                className={`min-w-[32px] cursor-pointer rounded-lg px-2.5 py-1.5 font-bold transition ${
                  item === paginaActual
                    ? 'bg-[#FF4500] text-white shadow-sm'
                    : 'border border-white/20 bg-white/10 text-white/85 hover:border-[#00A8E8] hover:bg-white/15'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={paginaActual >= totalPaginas}
            onClick={() => alCambiarPagina(paginaActual + 1)}
            className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-semibold text-white transition hover:border-[#00A8E8] hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </nav>
        </div>
      )}
    </section>
  )
}

export default ListaPedidosPaginable
