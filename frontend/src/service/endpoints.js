import { Variables } from '../config/variables'

export const MENSAJE_ERROR_CONEXION =
  'No pudimos comunicarnos con el sistema en este momento. Por favor, inténtalo nuevamente en unos minutos.'

export const obtenerMensaje = (
  error,
  mensajePorDefecto = MENSAJE_ERROR_CONEXION,
) => {
  const texto = String(error?.message || error || '').trim()
  if (!texto) return mensajePorDefecto

  const textoMin = texto.toLowerCase()
  if (
    textoMin.includes('failed to fetch') ||
    textoMin.includes('fetch') ||
    textoMin.includes('networkerror') ||
    textoMin.includes('network request failed') ||
    textoMin.includes('load failed') ||
    textoMin.includes('err_connection') ||
    textoMin.includes('unexpected token') ||
    textoMin.includes(' internal server error')
  ) {
    return MENSAJE_ERROR_CONEXION
  }

  return texto
}

const esRutaAuthPublica = (url) => {
  const texto = String(url || '')
  return (
    texto.includes('/auth/login') ||
    texto.includes('/auth/registro') ||
    texto.includes('/auth/recuperar-clave') ||
    texto.includes('/auth/logout')
  )
}

export const realizarPeticion = async (url, opciones = {}) => {
  let respuesta
  try {
    respuesta = await fetch(url, opciones)
  } catch {
    throw new Error(MENSAJE_ERROR_CONEXION)
  }

  const headers = opciones?.headers || {}
  const envioToken = Boolean(headers.Authorization || headers.authorization)
  if (respuesta.status === 401 && envioToken && !esRutaAuthPublica(url)) {
    try {
      window.dispatchEvent(new Event('sesion_expirada'))
    } catch {
      // Entorno sin soporte de window
    }
  }

  return respuesta
}

const construirQueryPaginacion = ({ page = 0, size = 5, estado = '' } = {}) => {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('size', String(size))
  if (estado) {
    params.set('estado', estado)
  }
  return params.toString()
}

export const Rutas = {
  login: `${Variables.apiUrl}/auth/login`,
  registro: `${Variables.apiUrl}/auth/registro`,
  recuperarClave: `${Variables.apiUrl}/auth/recuperar-clave`,
  perfil: `${Variables.apiUrl}/auth/perfil`,
  validarToken: `${Variables.apiUrl}/auth/validar`,
  refresh: `${Variables.apiUrl}/auth/refresh`,
  logout: `${Variables.apiUrl}/auth/logout`,
  productos: `${Variables.apiUrl}/catalogo`,
  producto: (id) => `${Variables.apiUrl}/catalogo/${id}`,
  inventario: `${Variables.apiUrl}/inventario`,
  movimientosInventario: `${Variables.apiUrl}/inventario/movimientos`,
  confirmarMovimientoInventario: (id) =>
    `${Variables.apiUrl}/inventario/movimientos/${id}/confirmar`,
  ventas: `${Variables.apiUrl}/ventas`,
  misPedidos: `${Variables.apiUrl}/ventas/mis-pedidos`,
  misPedidosPaginado: (opciones = {}) =>
    `${Variables.apiUrl}/ventas/mis-pedidos/paginado?${construirQueryPaginacion(opciones)}`,
  ventasPaginado: (opciones = {}) =>
    `${Variables.apiUrl}/ventas/paginado?${construirQueryPaginacion(opciones)}`,
  ventasUsuario: (idUsuario) =>
    `${Variables.apiUrl}/ventas/usuario/${idUsuario}`,
  ventasUsuarioPaginado: (idUsuario, opciones = {}) =>
    `${Variables.apiUrl}/ventas/usuario/${idUsuario}/paginado?${construirQueryPaginacion(opciones)}`,
  venta: (id) => `${Variables.apiUrl}/ventas/${id}`,
  seguimientoPorCodigo: (codigo) =>
    `${Variables.apiUrl}/ventas/seguimiento/${encodeURIComponent(codigo)}`,
  ventaRepartidor: (id, repartidor) =>
    `${Variables.apiUrl}/ventas/${id}/asignar-repartidor?repartidor=${encodeURIComponent(repartidor)}`,
  ventaEntregar: (id) => `${Variables.apiUrl}/ventas/${id}/entregar`,
  pagos: `${Variables.apiUrl}/pagos`,
  repartidores: `${Variables.apiUrl}/usuarios/rol/REPARTIDOR`,
}
