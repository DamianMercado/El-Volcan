import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom'
import { useSesion } from '../context/Sesion.jsx'
import {
  ListarMisPedidos,
  esPedidoDelUsuario,
  ObtenerPedidoPorCodigoSeguimiento,
  normalizarCodigoSeguimiento,
  obtenerUltimoPedido,
} from '../service/pedidoService.js'
import { ListarRepartidores } from '../service/inventarioService.js'
import { CabeceraSeguimiento } from '../components/seguimiento/CabeceraSeguimiento.jsx'
import { PedidoActualDesplegable } from '../components/seguimiento/PedidoActualDesplegable.jsx'
import { ListaPedidosPaginable } from '../components/seguimiento/ListaPedidosPaginable.jsx'
import { EstadoVacio } from '../components/ui/EstadoVacio.jsx'
import { BannerAlerta } from '../components/ui/BannerAlerta.jsx'
import { EsqueletoSeguimiento } from '../components/ui/Esqueleto.jsx'

export function SeguimientoPedido() {
  const { id: idRuta } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { usuario } = useSesion()

  const pedidoInicialState = location.state?.pedido || null

  const [pedidos, setPedidos] = useState([])
  const [repartidores, setRepartidores] = useState([])
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState(
    () => idRuta || pedidoInicialState?.id || ''
  )
  const [pedidoInvitado, setPedidoInvitado] = useState(() =>
    !usuario ? pedidoInicialState : null
  )
  const [codigoConsulta, setCodigoConsulta] = useState(() =>
    idRuta
      ? normalizarCodigoSeguimiento(idRuta)
      : normalizarCodigoSeguimiento(pedidoInicialState?.codigo || '')
  )
  const [ultimoPedidoLocal] = useState(() => obtenerUltimoPedido())
  const [cargando, setCargando] = useState(() =>
    Boolean(usuario || (!usuario && idRuta && !pedidoInicialState))
  )
  const [buscandoCodigo, setBuscandoCodigo] = useState(false)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')

  // Filtros y paginación de la lista de pedidos
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')
  const [paginaActual, setPaginaActual] = useState(1)
  const [tamanoPagina, setTamanoPagina] = useState(5)

  const obtenerDatosSeguimiento = useCallback(async () => {
    if (!usuario) {
      return { listaFinal: [], listaRepartidores: [] }
    }

    const [listaPedidosPropios, listaRepartidores] = await Promise.all([
      ListarMisPedidos(usuario),
      ListarRepartidores().catch(() => []),
    ])

    const listaFinal = listaPedidosPropios.filter((p) =>
      esPedidoDelUsuario(p, usuario)
    )

    return {
      listaFinal,
      listaRepartidores: Array.isArray(listaRepartidores)
        ? listaRepartidores
        : [],
    }
  }, [usuario])

  // Carga para cliente autenticado
  useEffect(() => {
    if (!usuario) {
      return
    }

    let montado = true

    obtenerDatosSeguimiento()
      .then(({ listaFinal, listaRepartidores }) => {
        if (!montado) return
        setError('')
        setPedidos(listaFinal)
        setRepartidores(listaRepartidores)
        if (listaFinal.length > 0) {
          setPedidoSeleccionadoId((prevId) => {
            const buscado = idRuta || prevId
            const encontrado = listaFinal.find(
              (p) =>
                String(p.id) === String(buscado) ||
                String(p.codigo).toLowerCase() === String(buscado).toLowerCase()
            )
            return encontrado ? String(encontrado.id) : String(listaFinal[0].id)
          })
        } else {
          setPedidoSeleccionadoId('')
        }
      })
      .catch((err) => {
        if (!montado) return
        setPedidos([])
        setPedidoSeleccionadoId('')
        setError(
          err?.message ||
            'No pudimos cargar el seguimiento de tus pedidos desde el servidor.'
        )
      })
      .finally(() => {
        if (montado) setCargando(false)
      })

    return () => {
      montado = false
    }
  }, [usuario, obtenerDatosSeguimiento, idRuta])

  // Carga por código de seguimiento para usuario invitado (sin sesión)
  useEffect(() => {
    if (usuario || !idRuta) {
      return
    }

    let montado = true
    const coincideState =
      pedidoInicialState &&
      (String(pedidoInicialState.id) === String(idRuta) ||
        normalizarCodigoSeguimiento(pedidoInicialState.codigo) ===
          normalizarCodigoSeguimiento(idRuta))

    const codigoObjetivo = coincideState
      ? normalizarCodigoSeguimiento(pedidoInicialState.codigo || idRuta)
      : normalizarCodigoSeguimiento(idRuta)

    ObtenerPedidoPorCodigoSeguimiento(codigoObjetivo)
      .then((pedidoServidor) => {
        if (!montado) return
        setError('')
        setPedidoInvitado(pedidoServidor)
        setCodigoConsulta(pedidoServidor.codigo || codigoObjetivo)
      })
      .catch((err) => {
        if (!montado) return
        if (coincideState && err?.status !== 404 && err?.status !== 403) {
          setPedidoInvitado(pedidoInicialState)
          setCodigoConsulta(pedidoInicialState.codigo || codigoObjetivo)
        } else {
          setPedidoInvitado(null)
          setError(
            err?.message ||
              `No encontramos un pedido con el código ${codigoObjetivo}.`
          )
        }
      })
      .finally(() => {
        if (montado) setCargando(false)
      })

    return () => {
      montado = false
    }
  }, [usuario, idRuta, pedidoInicialState])

  const consultarPedidoPorCodigo = async (codigoRaw) => {
    const codigoLimpio = normalizarCodigoSeguimiento(codigoRaw)
    if (!codigoLimpio) {
      setError('Ingresa un código de seguimiento válido (ej. EVNR-001).')
      return
    }

    setBuscandoCodigo(true)
    setError('')
    try {
      const encontrado = await ObtenerPedidoPorCodigoSeguimiento(codigoLimpio)
      setPedidoInvitado(encontrado)
      setCodigoConsulta(encontrado.codigo || codigoLimpio)
      navigate(
        `/seguimiento/${encodeURIComponent(encontrado.codigo || codigoLimpio)}`,
        { replace: true }
      )
    } catch (err) {
      setError(
        err?.message ||
          `No encontramos un pedido con el código ${codigoLimpio}.`
      )
    } finally {
      setBuscandoCodigo(false)
    }
  }

  const manejarEnvioCodigo = (e) => {
    e.preventDefault()
    void consultarPedidoPorCodigo(codigoConsulta)
  }

  const actualizarEstado = async () => {
    setActualizando(true)
    setError('')
    try {
      if (usuario) {
        const { listaFinal, listaRepartidores } =
          await obtenerDatosSeguimiento()
        setPedidos(listaFinal)
        setRepartidores(listaRepartidores)
      } else if (pedidoInvitado?.codigo) {
        const actualizado = await ObtenerPedidoPorCodigoSeguimiento(
          pedidoInvitado.codigo
        )
        setPedidoInvitado(actualizado)
      }
    } catch (err) {
      setError(
        err?.message ||
          'No pudimos actualizar el estado del pedido en este momento.'
      )
    } finally {
      setActualizando(false)
    }
  }

  const pedidosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return pedidos.filter((p) => {
      if (
        filtroEstado !== 'Todos' &&
        String(p.estado || '').toLowerCase() !== filtroEstado.toLowerCase()
      ) {
        return false
      }
      if (!texto) return true
      const itemsTexto = Array.isArray(p.items)
        ? p.items.map((it) => it.producto?.nombre || '').join(' ')
        : ''
      const campos = [
        p.codigo,
        p.id,
        p.direccion,
        p.comuna,
        p.detalle,
        p.repartidor,
        itemsTexto,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return campos.includes(texto)
    })
  }, [pedidos, filtroEstado, busqueda])

  const totalElementos = pedidosFiltrados.length
  const totalPaginas = Math.max(1, Math.ceil(totalElementos / tamanoPagina))
  const paginaSegura = Math.min(Math.max(1, paginaActual), totalPaginas)

  const pedidosPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * tamanoPagina
    return pedidosFiltrados.slice(inicio, inicio + tamanoPagina)
  }, [pedidosFiltrados, paginaSegura, tamanoPagina])

  const pedidoActivoUsuario = useMemo(() => {
    if (pedidos.length === 0) return null
    const buscado = idRuta || pedidoSeleccionadoId
    return (
      pedidos.find(
        (p) =>
          String(p.id) === String(buscado) ||
          String(p.codigo).toLowerCase() === String(buscado).toLowerCase()
      ) || pedidos[0]
    )
  }, [pedidos, idRuta, pedidoSeleccionadoId])

  const pedidoActivo = usuario ? pedidoActivoUsuario : pedidoInvitado

  const seleccionarPedido = (pedido) => {
    if (!pedido) return
    setPedidoSeleccionadoId(String(pedido.id))
    navigate(`/seguimiento/${pedido.id}`, { replace: true })
  }

  const cambiarFiltroEstado = (nuevoEstado) => {
    setFiltroEstado(nuevoEstado)
    setPaginaActual(1)
  }

  const cambiarBusqueda = (nuevoTexto) => {
    setBusqueda(nuevoTexto)
    setPaginaActual(1)
  }

  const cambiarTamanoPagina = (nuevoTamano) => {
    setTamanoPagina(nuevoTamano)
    setPaginaActual(1)
  }

  if (cargando) {
    return (
      <main className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-[#0A2540] to-[#113a63] px-4 py-7 md:px-6">
        <EsqueletoSeguimiento />
      </main>
    )
  }

  // Vista sin sesión y sin pedido cargado: buscador por código de seguimiento
  if (!usuario && !pedidoActivo) {
    return (
      <main className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-gradient-to-b from-[#0A2540] to-[#113a63] px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0A2540]/90 p-7 shadow-2xl backdrop-blur-md md:p-8">
          <div className="mb-6 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00A8E8]">
              Seguimiento sin cuenta
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold text-white md:text-3xl">
              Sigue tu Pedido
            </h1>
            <p className="mt-1.5 text-sm text-white/70">
              Ingresa el código de seguimiento de tu boleta (ej. EVNR-001) para
              consultar el estado de tu despacho en vivo.
            </p>
          </div>

          {error && <BannerAlerta mensaje={error} tipo="error" className="mb-4" />}

          <form onSubmit={manejarEnvioCodigo} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="codigo-seguimiento"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-white/90"
              >
                Código de seguimiento
              </label>
              <input
                id="codigo-seguimiento"
                type="text"
                value={codigoConsulta}
                onChange={(e) =>
                  setCodigoConsulta(e.target.value.toUpperCase())
                }
                placeholder="Ej: EVNR-001"
                autoComplete="off"
                className="w-full rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 font-mono text-sm font-semibold uppercase text-white placeholder-white/45 transition focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={buscandoCodigo}
              className="w-full cursor-pointer rounded-xl bg-[#FF4500] py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#e03d00] disabled:opacity-60"
            >
              {buscandoCodigo ? 'Buscando pedido...' : 'Seguir Pedido'}
            </button>
          </form>

          {ultimoPedidoLocal?.codigo && !ultimoPedidoLocal?.idUsuario && (
            <div className="mt-4 rounded-xl border border-[#00A8E8]/30 bg-[#00A8E8]/10 px-3.5 py-2.5 text-xs text-white/85">
              <span>Último pedido realizado en este navegador: </span>
              <button
                type="button"
                onClick={() =>
                  void consultarPedidoPorCodigo(ultimoPedidoLocal.codigo)
                }
                className="cursor-pointer font-mono font-bold text-[#00A8E8] underline hover:text-white"
              >
                {ultimoPedidoLocal.codigo}
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-white/15 pt-5 text-center">
            <p className="m-0 text-xs text-white/70">
              ¿Tienes una cuenta? Inicia sesión para ver todo tu historial de
              pedidos.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mt-3 w-full cursor-pointer rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-bold text-white transition hover:border-[#00A8E8] hover:bg-white/15"
            >
              Iniciar Sesión
            </button>
          </div>
        </div>
      </main>
    )
  }

  // Vista autenticada sin pedidos registrados
  if (usuario && !pedidoActivo) {
    return (
      <main className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-gradient-to-b from-[#0A2540] to-[#113a63] p-6">
        <div className="w-full max-w-md">
          {error && <BannerAlerta mensaje={error} tipo="error" className="mb-4" />}
          <EstadoVacio
            titulo="Aún no tienes pedidos registrados"
            descripcion="Cuando realices un pedido de gas o accesorios, podrás seguir su despacho en vivo desde aquí."
            textoBoton="Ir al Catálogo de Productos"
            alAccionar={() => navigate('/productos')}
            variante="oscuro"
          />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-[#0A2540] to-[#113a63] pb-12 text-white">
      {/* Barra superior: Actualizar estado + selector "Tus pedidos:" (autenticado) o buscador por código (invitado) */}
      <div className="border-b border-white/15 bg-[#0A2540]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={actualizarEstado}
              disabled={actualizando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-[#00A8E8] hover:bg-white/15 disabled:opacity-60"
            >
              <svg
                className={`h-3.5 w-3.5 text-[#00A8E8] ${actualizando ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>{actualizando ? 'Actualizando...' : 'Actualizar estado'}</span>
            </button>
          </div>

          {usuario ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="selector-tus-pedidos"
                className="text-sm font-medium text-white/75"
              >
                Tus pedidos:
              </label>
              <select
                id="selector-tus-pedidos"
                value={String(pedidoActivo.id)}
                onChange={(e) => {
                  const elegido = pedidos.find(
                    (p) => String(p.id) === e.target.value
                  )
                  if (elegido) seleccionarPedido(elegido)
                }}
                className="min-w-[250px] cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25 focus:outline-none"
              >
                {pedidos.map((p) => (
                  <option
                    key={p.id}
                    value={String(p.id)}
                    className="bg-[#0A2540] text-white"
                  >
                    {`${p.codigo} — ${p.estado} (${p.fecha})`}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <form
              onSubmit={manejarEnvioCodigo}
              className="flex flex-wrap items-center gap-2"
            >
              <label
                htmlFor="codigo-seguimiento-barra"
                className="text-xs font-medium text-white/75"
              >
                Código de seguimiento:
              </label>
              <input
                id="codigo-seguimiento-barra"
                type="text"
                value={codigoConsulta}
                onChange={(e) =>
                  setCodigoConsulta(e.target.value.toUpperCase())
                }
                placeholder="EVNR-001"
                autoComplete="off"
                className="w-36 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-xs font-semibold uppercase text-white placeholder-white/45 transition focus:border-[#00A8E8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={buscandoCodigo}
                className="cursor-pointer rounded-xl bg-[#FF4500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#e03d00] disabled:opacity-60"
              >
                {buscandoCodigo ? 'Buscando...' : 'Buscar'}
              </button>
              <Link
                to="/login"
                className="ml-1 text-xs font-semibold text-[#00A8E8] no-underline hover:underline"
              >
                Iniciar sesión
              </Link>
            </form>
          )}
        </div>
      </div>

      {/* Contenido principal */}
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-6 md:px-6">
        {error && <BannerAlerta mensaje={error} tipo="error" />}

        {/* Tarjeta superior de Seguimiento en vivo + 4 pasos */}
        <CabeceraSeguimiento pedido={pedidoActivo} />

        {/* Bloque desplegable 1: Pedido Actual (Repartidor, Detalle e Historial de izquierda a derecha) */}
        <PedidoActualDesplegable
          pedido={pedidoActivo}
          repartidores={repartidores}
          abiertoInicial
        />

        {/* Bloque desplegable 2: Todos Mis Pedidos (solo para clientes con sesión iniciada) */}
        {usuario && (
          <ListaPedidosPaginable
            pedidos={pedidosPaginados}
            pedidoSeleccionadoId={pedidoActivo.id}
            filtroEstado={filtroEstado}
            busqueda={busqueda}
            paginaActual={paginaSegura}
            tamanoPagina={tamanoPagina}
            totalElementos={totalElementos}
            totalPaginas={totalPaginas}
            alCambiarFiltro={cambiarFiltroEstado}
            alCambiarBusqueda={cambiarBusqueda}
            alCambiarPagina={setPaginaActual}
            alCambiarTamanoPagina={cambiarTamanoPagina}
            alSeleccionarPedido={seleccionarPedido}
            abiertoInicial={false}
          />
        )}
      </div>
    </main>
  )
}

export default SeguimientoPedido
