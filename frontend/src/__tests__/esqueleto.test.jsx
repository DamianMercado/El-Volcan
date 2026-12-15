import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import * as ModuloEsqueleto from '../components/ui/Esqueleto.jsx'
import { CarritoProvider } from '../context/Carrito.jsx'
import { SesionProvider } from '../context/Sesion.jsx'
import { Productos } from '../pages/Productos.jsx'
import { Administradora } from '../pages/Administradora.jsx'
import { AdminProductosLista } from '../pages/AdminProductosLista.jsx'
import { AdminProductoFormulario } from '../pages/AdminProductoFormulario.jsx'
import { SeguimientoPedido } from '../pages/SeguimientoPedido.jsx'
import { Repartidor } from '../pages/Repartidor.jsx'
import { IniciarSesion } from '../pages/IniciarSesion.jsx'
import { Registro } from '../pages/Registro.jsx'
import { RecuperarContrasena } from '../pages/RecuperarContrasena.jsx'
import { CreacionPedido } from '../pages/CreacionPedido.jsx'
import { Pago } from '../pages/Pago.jsx'
import { PedidoCreado } from '../pages/PedidoCreado.jsx'
import { guardarSesion } from '../utils/token.js'

const crearPromesaControlada = () => {
  let resolver
  let rechazar
  const promesa = new Promise((res, rej) => {
    resolver = res
    rechazar = rej
  })
  return { promesa, resolver, rechazar }
}

const PRODUCTO_MOCK = {
  id: 6,
  codigo: 'CL003',
  nombre: 'Cilindro gas licuado 15 kg',
  descripcion: 'Cilindro de gas licuado para hogar',
  precio: 31990,
  stock: 25,
  minimo: 10,
  categoria: 'Cilindros',
  imagen: '',
}

const PEDIDO_MOCK = {
  id: 10,
  codigoVenta: 'EV-110',
  idUsuario: 4,
  cliente: 'Cliente Usuario',
  email: 'cliente@el-volcan.com',
  telefono: '+56 9 4444 4444',
  direccion: 'Av. Concha y Toro 1420',
  comuna: 'Puente Alto',
  detalle: '1 (Cilindro gas licuado 15 kg x1)',
  total: 31990,
  metodoPago: 'pagar_ahora',
  subMetodoPago: 'webpay',
  estadoVenta: 'EN_RUTA',
  estadoPago: 'PAGADO',
  repartidor: 'Carlos Ruiz',
  fechaVenta: '2026-11-25T15:05:00Z',
  items: [
    {
      codigoProducto: 'CL003',
      nombreProducto: 'Cilindro gas licuado 15 kg',
      precioUnitario: 31990,
      cantidad: 1,
      subtotal: 31990,
    },
  ],
}

describe('Carga de esqueleto ligada únicamente a respuestas reales del servidor', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('no exporta temporizadores fijos ni esperas artificiales en Esqueleto.jsx', () => {
    expect(ModuloEsqueleto.DURACION_ESQUELETO_MS).toBeUndefined()
    expect(ModuloEsqueleto.esperarEsqueleto).toBeUndefined()
    expect(ModuloEsqueleto.useEsperaEsqueleto).toBeUndefined()
  })

  it('Productos muestra el esqueleto solo mientras espera al servidor y carga de inmediato al responder', async () => {
    const diferido = crearPromesaControlada()
    const spyTimeout = vi.spyOn(globalThis, 'setTimeout')
    vi.spyOn(globalThis, 'fetch').mockReturnValue(diferido.promesa)

    render(
      <CarritoProvider>
        <MemoryRouter>
          <Productos />
        </MemoryRouter>
      </CarritoProvider>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando catálogo de productos' })
    ).toBeInTheDocument()

    await act(async () => {
      diferido.resolver({
        ok: true,
        json: async () => [PRODUCTO_MOCK],
      })
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando catálogo de productos' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Cilindro gas licuado 15 kg')).toBeInTheDocument()

    const llamadas2s = spyTimeout.mock.calls.filter(([, ms]) => ms === 2000)
    expect(llamadas2s).toHaveLength(0)
  })

  it('Productos oculta el esqueleto de inmediato y muestra el error si el servidor falla', async () => {
    const diferido = crearPromesaControlada()
    vi.spyOn(globalThis, 'fetch').mockReturnValue(diferido.promesa)

    render(
      <CarritoProvider>
        <MemoryRouter>
          <Productos />
        </MemoryRouter>
      </CarritoProvider>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando catálogo de productos' })
    ).toBeInTheDocument()

    await act(async () => {
      diferido.rechazar(new Error('Failed to fetch'))
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando catálogo de productos' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/No pudimos comunicarnos con el sistema/i)
    ).toBeInTheDocument()
  })

  it('AdminProductosLista muestra esqueletos mientras espera al servidor y los quita al recibir los productos', async () => {
    const diferido = crearPromesaControlada()
    vi.spyOn(globalThis, 'fetch').mockReturnValue(diferido.promesa)

    render(
      <MemoryRouter>
        <AdminProductosLista />
      </MemoryRouter>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando resumen' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status', { name: 'Cargando registros de tabla' })
    ).toBeInTheDocument()

    await act(async () => {
      diferido.resolver({
        ok: true,
        json: async () => [PRODUCTO_MOCK],
      })
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando resumen' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('status', { name: 'Cargando registros de tabla' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Cilindro gas licuado 15 kg')).toBeInTheDocument()
  })

  it('AdminProductoFormulario no muestra esqueleto al crear y sí lo muestra al editar mientras carga el producto', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/administradora/productos/nuevo']}>
        <Routes>
          <Route
            path="/administradora/productos/nuevo"
            element={<AdminProductoFormulario />}
          />
        </Routes>
      </MemoryRouter>
    )

    expect(
      screen.queryByRole('status', { name: 'Cargando formulario del producto' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Crear producto/i })
    ).toBeInTheDocument()
    unmount()

    const diferido = crearPromesaControlada()
    vi.spyOn(globalThis, 'fetch').mockReturnValue(diferido.promesa)

    render(
      <MemoryRouter initialEntries={['/administradora/productos/6/editar']}>
        <Routes>
          <Route
            path="/administradora/productos/:id/editar"
            element={<AdminProductoFormulario />}
          />
        </Routes>
      </MemoryRouter>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando formulario del producto' })
    ).toBeInTheDocument()

    await act(async () => {
      diferido.resolver({
        ok: true,
        json: async () => PRODUCTO_MOCK,
      })
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando formulario del producto' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByDisplayValue('Cilindro gas licuado 15 kg')
    ).toBeInTheDocument()
  })

  it('Administradora muestra y quita el esqueleto de cada sección según responde cada endpoint', async () => {
    const prodDif = crearPromesaControlada()
    const pedDif = crearPromesaControlada()
    const solDif = crearPromesaControlada()
    const repDif = crearPromesaControlada()

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const ruta = String(url)
      if (ruta.includes('/catalogo')) return prodDif.promesa
      if (ruta.includes('/ventas')) return pedDif.promesa
      if (ruta.includes('/inventario/movimientos')) return solDif.promesa
      if (ruta.includes('/usuarios/rol/REPARTIDOR')) return repDif.promesa
      return Promise.resolve({ ok: true, json: async () => [] })
    })

    render(
      <MemoryRouter>
        <Administradora />
      </MemoryRouter>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando resumen' })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('status', { name: 'Cargando registros de tabla' })
    ).toHaveLength(2)

    await act(async () => {
      prodDif.resolver({ ok: true, json: async () => [PRODUCTO_MOCK] })
    })

    // La sección de alertas de stock ya se cargó, mientras pedidos sigue esperando
    expect(
      screen.getAllByRole('status', { name: 'Cargando registros de tabla' })
    ).toHaveLength(1)
    expect(
      screen.getByRole('status', { name: 'Cargando resumen' })
    ).toBeInTheDocument()

    await act(async () => {
      pedDif.resolver({ ok: true, json: async () => [PEDIDO_MOCK] })
      solDif.resolver({ ok: true, json: async () => [] })
      repDif.resolver({ ok: true, json: async () => [] })
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('SeguimientoPedido y Repartidor muestran su esqueleto solo mientras esperan la respuesta del servidor', async () => {
    guardarSesion({
      id: 4,
      idUsuario: 4,
      nombres: 'Cliente',
      apellidos: 'Usuario',
      email: 'cliente@el-volcan.com',
      rol: 'cliente',
    })

    const segPedidos = crearPromesaControlada()
    const segRepartidores = crearPromesaControlada()

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return segRepartidores.promesa
      }
      return segPedidos.promesa
    })

    const { unmount } = render(
      <SesionProvider>
        <MemoryRouter initialEntries={['/seguimiento']}>
          <Routes>
            <Route path="/seguimiento" element={<SeguimientoPedido />} />
          </Routes>
        </MemoryRouter>
      </SesionProvider>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando seguimiento de pedidos' })
    ).toBeInTheDocument()

    await act(async () => {
      segPedidos.resolver({ ok: true, json: async () => [PEDIDO_MOCK] })
      segRepartidores.resolver({ ok: true, json: async () => [] })
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando seguimiento de pedidos' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Pedido #EV-110')).toBeInTheDocument()
    unmount()

    localStorage.clear()
    guardarSesion({
      id: 3,
      idUsuario: 3,
      nombreUsuario: 'Carlos Ruiz',
      nombres: 'Carlos',
      apellidos: 'Ruiz',
      email: 'repartidor@el-volcan.com',
      rol: 'repartidor',
    })

    const repPedidos = crearPromesaControlada()
    const repLista = crearPromesaControlada()
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return repLista.promesa
      }
      return repPedidos.promesa
    })

    render(
      <SesionProvider>
        <MemoryRouter initialEntries={['/repartidor']}>
          <Routes>
            <Route path="/repartidor" element={<Repartidor />} />
          </Routes>
        </MemoryRouter>
      </SesionProvider>
    )

    expect(
      screen.getByRole('status', { name: 'Cargando pedidos de reparto' })
    ).toBeInTheDocument()

    await act(async () => {
      repPedidos.resolver({ ok: true, json: async () => [PEDIDO_MOCK] })
      repLista.resolver({ ok: true, json: async () => [] })
    })

    expect(
      screen.queryByRole('status', { name: 'Cargando pedidos de reparto' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Mis entregas en ruta')).toBeInTheDocument()
  })

  it('las vistas sin carga inicial desde el servidor se muestran de inmediato sin esqueleto y solo muestran esqueleto al enviar una petición', async () => {
    const pedidoLocal = {
      id: '10',
      codigo: 'EV-110',
      cliente: 'Cliente Usuario',
      email: 'cliente@el-volcan.com',
      direccion: 'Av. Concha y Toro 1420',
      total: 31990,
      metodoPago: 'pagar_ahora',
      subMetodoPago: 'webpay',
      estadoPago: 'pendiente',
      items: [{ producto: PRODUCTO_MOCK, cantidad: 1, subtotal: 31990 }],
    }
    localStorage.setItem('ultimo_pedido_creado', JSON.stringify(pedidoLocal))

    const vistasSinFetchInicial = [
      <MemoryRouter key="login">
        <IniciarSesion />
      </MemoryRouter>,
      <MemoryRouter key="registro">
        <Registro />
      </MemoryRouter>,
      <MemoryRouter key="recuperar">
        <RecuperarContrasena />
      </MemoryRouter>,
      <CarritoProvider key="creacion">
        <MemoryRouter>
          <CreacionPedido />
        </MemoryRouter>
      </CarritoProvider>,
      <CarritoProvider key="pago">
        <MemoryRouter>
          <Pago />
        </MemoryRouter>
      </CarritoProvider>,
      <MemoryRouter key="recibo">
        <PedidoCreado />
      </MemoryRouter>,
    ]

    for (const vista of vistasSinFetchInicial) {
      const { unmount } = render(vista)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      unmount()
    }

    // Al enviar el formulario de inicio de sesión sí espera al servidor y muestra EsqueletoProceso
    const loginDif = crearPromesaControlada()
    vi.spyOn(globalThis, 'fetch').mockReturnValue(loginDif.promesa)

    render(
      <MemoryRouter>
        <IniciarSesion />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByPlaceholderText('tu@correo.com'), {
      target: { value: 'cliente@el-volcan.com' },
    })
    fireEvent.change(screen.getByPlaceholderText('Contraseña'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    expect(
      screen.getByRole('status', {
        name: 'Verificando credenciales de acceso...',
      })
    ).toBeInTheDocument()

    await act(async () => {
      loginDif.resolver({
        ok: false,
        status: 400,
        json: async () => ({ mensaje: 'Credenciales inválidas' }),
      })
    })

    expect(
      screen.queryByRole('status', {
        name: 'Verificando credenciales de acceso...',
      })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Credenciales inválidas')).toBeInTheDocument()
  })
})
