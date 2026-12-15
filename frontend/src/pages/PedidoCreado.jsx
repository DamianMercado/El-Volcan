import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { obtenerUltimoPedido } from '../service/pedidoService.js'
import { obtenerSesion } from '../utils/token.js'
import { EstadoVacio } from '../components/ui/EstadoVacio.jsx'
import { ReciboCabecera } from '../components/recibo/ReciboCabecera.jsx'
import { ReciboTablaItems } from '../components/recibo/ReciboTablaItems.jsx'
import { ReciboTotales } from '../components/recibo/ReciboTotales.jsx'
import { ReciboTalonCorte } from '../components/recibo/ReciboTalonCorte.jsx'

export function PedidoCreado() {
  const location = useLocation()
  const navigate = useNavigate()
  const usuario = obtenerSesion()

  const [pedido] = useState(() => {
    return location.state?.pedido || obtenerUltimoPedido()
  })
  const [copiado, setCopiado] = useState(false)

  const numeroRecibo =
    String(pedido?.id || '').replace(/\D/g, '') || String(pedido?.id || '1')
  const prefijoRespaldo = pedido?.idUsuario != null ? 'EVR' : 'EVNR'
  const codigoSeguimiento =
    pedido?.codigo || `${prefijoRespaldo}-${numeroRecibo.padStart(3, '0')}`

  const copiarCodigoSeguimiento = async () => {
    try {
      await navigator.clipboard?.writeText(codigoSeguimiento)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Navegador sin permiso de portapapeles
    }
  }

  const descargarComprobante = () => {
    if (!pedido) return
    const tituloAnterior = document.title
    document.title = `Comprobante-${numeroRecibo}`
    window.print()
    document.title = tituloAnterior
  }

  if (!pedido) {
    return (
      <main className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md">
          <EstadoVacio
            titulo="No se encontró ningún pedido reciente"
            descripcion="Aún no has generado un pedido en esta sesión."
            textoBoton="Ir al Catálogo de Productos"
            alAccionar={() => navigate('/productos')}
          />
        </div>
      </main>
    )
  }

  const esPagado = pedido.estadoPago === 'pagado'
  const esEfectivo =
    pedido.metodoPago === 'repartidor' && pedido.subMetodoPago === 'efectivo'
  const esTarjetaRepartidor =
    pedido.metodoPago === 'repartidor' && pedido.subMetodoPago === 'tarjeta'

  return (
    <main className="min-h-[calc(100vh-140px)] bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <article
          className="rounded-xl border border-slate-300 bg-white p-6 shadow-md md:p-10 print:border-0 print:shadow-none"
          id="documento-imprimible"
        >
          <ReciboCabecera
            pedido={pedido}
            numeroRecibo={numeroRecibo}
            codigoSeguimiento={codigoSeguimiento}
            esPagado={esPagado}
            esEfectivo={esEfectivo}
          />

          <ReciboTablaItems pedido={pedido} />

          <ReciboTotales
            pedido={pedido}
            esPagado={esPagado}
            esEfectivo={esEfectivo}
            esTarjetaRepartidor={esTarjetaRepartidor}
          />

          <ReciboTalonCorte
            pedido={pedido}
            numeroRecibo={numeroRecibo}
            esPagado={esPagado}
          />
        </article>

        {/* Aviso con código de seguimiento para consultar sin cuenta */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0A2540]/15 bg-[#0A2540] px-5 py-3.5 text-white shadow-sm print:hidden">
          <div className="text-xs sm:text-sm">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#00A8E8]">
              Código de seguimiento de tu pedido
            </span>
            <p className="m-0 mt-0.5 text-white/85">
              Guarda el código{' '}
              <strong className="font-mono text-base font-extrabold text-white">
                {codigoSeguimiento}
              </strong>{' '}
              para consultar el estado de tu despacho sin iniciar sesión.
            </p>
          </div>
          <button
            type="button"
            onClick={copiarCodigoSeguimiento}
            className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#00A8E8] hover:bg-white/15"
          >
            {copiado ? '¡Código copiado!' : 'Copiar código'}
          </button>
        </div>

        {/* Acciones de Navegación al final del comprobante */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 print:hidden">
          <button
            type="button"
            className="cursor-pointer rounded-lg bg-[#0A2540] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#13385f]"
            onClick={() =>
              navigate(`/seguimiento/${encodeURIComponent(codigoSeguimiento)}`, {
                state: { pedido },
              })
            }
          >
            Seguir mi Pedido
          </button>
          <button
            type="button"
            className="cursor-pointer rounded-lg bg-[#2358b9] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#1b4592]"
            onClick={descargarComprobante}
          >
            Descargar Comprobante
          </button>
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            onClick={() => navigate('/productos')}
          >
            Realizar Otro Pedido
          </button>
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            onClick={() => navigate('/')}
          >
            Volver al Inicio
          </button>
          {usuario?.rol === 'admin' && (
            <Link
              to="/administradora"
              className="rounded-lg bg-[#FF4500] px-5 py-2.5 text-sm font-bold text-white no-underline shadow transition hover:bg-[#e03d00]"
            >
              Ver Pedidos en Panel de Administración
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}

export default PedidoCreado
