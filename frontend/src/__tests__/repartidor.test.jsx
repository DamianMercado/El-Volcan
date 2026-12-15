import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SesionProvider } from '../context/Sesion.jsx'
import { CarritoProvider } from '../context/Carrito.jsx'
import { Repartidor } from '../pages/Repartidor.jsx'
import { Layout } from '../components/layouts/Layout.jsx'
import { RutaPrivada } from '../components/layouts/Rutas.jsx'
import {
  guardarSesion,
  obtenerSesion,
  LeerToken,
  GuardarToken,
  rutaSegunRol,
} from '../utils/token.js'

const VENTAS_REPARTO_MOCK = [
  {
    id: 10,
    codigoVenta: 'EV-110',
    idUsuario: 4,
    cliente: 'Cliente Usuario',
    rut: '44444444-4',
    telefono: '+56 9 4444 4444',
    direccion: 'Av. Concha y Toro 1420',
    comuna: 'Puente Alto',
    observacion: 'Portón negro, tocar timbre 2',
    detalle: '1 (Cilindro gas licuado 15 kg x1)',
    total: 31990,
    metodoPago: 'repartidor',
    estadoVenta: 'EN_RUTA',
    estadoPago: 'PENDIENTE',
    repartidor: 'Carlos Ruiz',
    fechaVenta: '2026-11-26T15:00:00Z',
    entrega: {
      direccion_entrega: 'Av. Concha y Toro 1420, Puente Alto',
      planta: 'Puente Alto',
      distancia_km: 4.8,
      tiempo_estimado_min: 8,
      ubicacion: {
        type: 'Point',
        coordinates: [-70.5828512, -33.5730806],
      },
    },
    items: [
      {
        codigoProducto: 'CL003',
        nombreProducto: 'Cilindro gas licuado 15 kg',
        precioUnitario: 31990,
        cantidad: 1,
        subtotal: 31990,
      },
    ],
  },
  {
    id: 11,
    codigoVenta: 'EV-111',
    idUsuario: 7,
    cliente: 'Camila Reyes',
    telefono: '+56 9 6666 7777',
    direccion: 'Av. Central 120',
    comuna: 'Puente Alto',
    observacion: 'Depto 204',
    detalle: '2 (Cilindro gas licuado 11 kg x2)',
    total: 47980,
    metodoPago: 'pagar_ahora',
    estadoVenta: 'PENDIENTE',
    estadoPago: 'PAGADO',
    repartidor: null,
    fechaVenta: '2026-11-26T15:10:00Z',
    items: [
      {
        codigoProducto: 'CL002',
        nombreProducto: 'Cilindro gas licuado 11 kg',
        precioUnitario: 23990,
        cantidad: 2,
        subtotal: 47980,
      },
    ],
  },
]

const REPARTIDORES_MOCK = [
  {
    id: 3,
    nombre: 'Carlos',
    apellido: 'Ruiz',
    telefono: '+56 9 3333 3333',
    comuna: 'Puente Alto',
    patenteCamion: 'KJ-WP-42',
    rol: 'REPARTIDOR',
  },
]

const renderAppRepartidor = (rutaInicial = '/repartidor') => {
  return render(
    <SesionProvider>
      <CarritoProvider>
        <MemoryRouter initialEntries={[rutaInicial]}>
          <Routes>
            <Route path="/login" element={<div>Pantalla Login</div>} />
            <Route element={<RutaPrivada roles={['admin']} />}>
              <Route path="/administradora" element={<div>Panel Admin</div>} />
            </Route>
            <Route element={<RutaPrivada roles={['repartidor']} />}>
              <Route path="/repartidor" element={<Repartidor />} />
              <Route path="/repartidor/:id" element={<Repartidor />} />
            </Route>
            <Route element={<Layout />}>
              <Route path="/" element={<div>Inicio Tienda</div>} />
              <Route path="/productos" element={<div>Catálogo Tienda</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CarritoProvider>
    </SesionProvider>
  )
}

describe('Ruta aislada Mobile-First de Repartidor (/repartidor)', () => {
  beforeEach(() => {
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
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('aisla al repartidor de Inicio, Productos, Seguimiento y Carrito y redirige su rol a /repartidor', async () => {
    expect(rutaSegunRol('repartidor')).toBe('/repartidor')
    expect(rutaSegunRol('REPARTIDOR')).toBe('/repartidor')

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      return { ok: true, json: async () => VENTAS_REPARTO_MOCK }
    })

    // Aunque intente entrar a /productos, Layout lo redirige a /repartidor
    renderAppRepartidor('/productos')

    expect(await screen.findByText('Mis entregas en ruta')).toBeInTheDocument()
    expect(screen.queryByText('Catálogo Tienda')).not.toBeInTheDocument()
    expect(screen.queryByText('Productos')).not.toBeInTheDocument()
    expect(screen.queryByText('Seguimiento')).not.toBeInTheDocument()
    expect(screen.queryByText('Inicio')).not.toBeInTheDocument()
  })

  it('muestra detalle del pedido con enlaces reales a Google Maps y Waze y permite completar la entrega', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      if (opts?.method === 'PUT' && String(url).includes('/entregar')) {
        return {
          ok: true,
          json: async () => ({
            ...VENTAS_REPARTO_MOCK[0],
            estadoVenta: 'ENTREGADO',
            estadoPago: 'PAGADO',
          }),
        }
      }
      return { ok: true, json: async () => VENTAS_REPARTO_MOCK }
    })

    renderAppRepartidor('/repartidor')

    // Seleccionar pedido en ruta #EV-110
    const tarjeta = await screen.findByText('Av. Concha y Toro 1420, Puente Alto')
    fireEvent.click(tarjeta)

    // Verifica detalle, nota y enlaces de navegación con coordenadas exactas
    expect(await screen.findByText('DESTINO DE ENTREGA')).toBeInTheDocument()
    expect(screen.getByText('Portón negro, tocar timbre 2')).toBeInTheDocument()

    const linkMaps = screen.getByRole('link', { name: /Google Maps/i })
    expect(linkMaps).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=-33.5730806,-70.5828512&travelmode=driving'
    )

    const linkWaze = screen.getByRole('link', { name: /Abrir Waze/i })
    expect(linkWaze).toHaveAttribute(
      'href',
      'https://waze.com/ul?ll=-33.5730806,-70.5828512&navigate=yes'
    )

    // Confirmación de entrega en 2 pasos
    fireEvent.click(screen.getByRole('button', { name: /Completar entrega/i }))
    fireEvent.click(
      screen.getByRole('button', { name: /Sí, marcar Entregado/i })
    )

    expect(
      await screen.findByText(/Entrega de #EV-110 completada correctamente/i)
    ).toBeInTheDocument()
  })

  it('permite tomar un pedido pendiente desde la pestaña Por Tomar', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      if (
        opts?.method === 'PUT' &&
        String(url).includes('/asignar-repartidor')
      ) {
        return {
          ok: true,
          json: async () => ({
            ...VENTAS_REPARTO_MOCK[1],
            estadoVenta: 'EN_RUTA',
            repartidor: 'Carlos Ruiz',
          }),
        }
      }
      return { ok: true, json: async () => VENTAS_REPARTO_MOCK }
    })

    renderAppRepartidor('/repartidor')

    await screen.findByText('Mis entregas en ruta')
    const barraInferior = screen.getByLabelText('Navegación de repartidor')
    fireEvent.click(
      within(barraInferior).getByRole('button', { name: /Por Tomar/i })
    )

    const pedidoPendiente = await screen.findByText('Av. Central 120, Puente Alto')
    fireEvent.click(pedidoPendiente)

    fireEvent.click(
      screen.getByRole('button', { name: /Tomar pedido e iniciar ruta/i })
    )

    expect(
      await screen.findByText(/Pedido #EV-111 asignado/i)
    ).toBeInTheDocument()
  })

  it('bloquea al repartidor de /administradora y redirige usuarios sin sesión a /login (REP-TC003, REP-TC004)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      return { ok: true, json: async () => VENTAS_REPARTO_MOCK }
    })

    // Repartidor intentando entrar a /administradora vuelve a /repartidor
    const { unmount } = renderAppRepartidor('/administradora')
    expect(await screen.findByText('Mis entregas en ruta')).toBeInTheDocument()
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument()
    unmount()

    // Usuario sin sesión intentando entrar a /repartidor va a /login
    localStorage.clear()
    renderAppRepartidor('/repartidor')
    await waitFor(() => {
      expect(screen.getByText('Pantalla Login')).toBeInTheDocument()
    })
  })

  it('filtra Por Tomar y aísla Mis Rutas y Entregados para mostrar solo pedidos del repartidor conectado (REP-TC005, REP-TC007)', async () => {
    const ventasMultiRepartidor = [
      ...VENTAS_REPARTO_MOCK,
      {
        id: 12,
        codigoVenta: 'EV-112',
        cliente: 'Cliente Otro En Ruta',
        direccion: 'Calle Ajena En Ruta 300',
        comuna: 'La Florida',
        total: 23990,
        estadoVenta: 'EN_RUTA',
        estadoPago: 'PAGADO',
        repartidor: 'Diego Fuentes',
        items: [],
      },
      {
        id: 13,
        codigoVenta: 'EV-113',
        cliente: 'Cliente Otro Pendiente',
        direccion: 'Calle Ajena Pendiente 400',
        comuna: 'La Florida',
        total: 23990,
        estadoVenta: 'PENDIENTE',
        estadoPago: 'PENDIENTE',
        repartidor: 'Diego Fuentes',
        items: [],
      },
      {
        id: 14,
        codigoVenta: 'EV-114',
        cliente: 'Cliente Propio Entregado',
        direccion: 'Av. Propia Entregada 500',
        comuna: 'Puente Alto',
        total: 31990,
        estadoVenta: 'ENTREGADO',
        estadoPago: 'PAGADO',
        repartidor: 'Carlos Ruiz',
        items: [],
      },
      {
        id: 15,
        codigoVenta: 'EV-115',
        cliente: 'Cliente Otro Entregado',
        direccion: 'Calle Ajena Entregada 600',
        comuna: 'La Florida',
        total: 31990,
        estadoVenta: 'ENTREGADO',
        estadoPago: 'PAGADO',
        repartidor: 'Diego Fuentes',
        items: [],
      },
    ]

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      return { ok: true, json: async () => ventasMultiRepartidor }
    })

    renderAppRepartidor('/repartidor')

    // En "Mis Rutas" solo aparece #EV-110 de Carlos Ruiz, nunca #EV-112 de Diego Fuentes
    expect(
      await screen.findByText('Av. Concha y Toro 1420, Puente Alto')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Calle Ajena En Ruta 300, La Florida')
    ).not.toBeInTheDocument()

    // En "Por Tomar" solo aparece #EV-111 sin repartidor, nunca #EV-113 de Diego Fuentes
    const barraInferior = screen.getByLabelText('Navegación de repartidor')
    fireEvent.click(
      within(barraInferior).getByRole('button', { name: /Por Tomar/i })
    )
    expect(
      await screen.findByText('Av. Central 120, Puente Alto')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Calle Ajena Pendiente 400, La Florida')
    ).not.toBeInTheDocument()

    // En "Entregados" solo aparece #EV-114 de Carlos Ruiz, nunca #EV-115 de Diego Fuentes
    fireEvent.click(
      within(barraInferior).getByRole('button', { name: /Entregados/i })
    )
    expect(
      await screen.findByText('Av. Propia Entregada 500, Puente Alto')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Calle Ajena Entregada 600, La Florida')
    ).not.toBeInTheDocument()
  })

  it('expone enlaces reales de Llamar y WhatsApp en el detalle y muestra error si falla el backend sin cambiar estado (REP-TC009, REP-TC011)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      if (opts?.method === 'PUT' && String(url).includes('/entregar')) {
        return {
          ok: false,
          status: 500,
          json: async () => ({
            mensaje: 'No fue posible registrar la entrega en ms-venta.',
          }),
        }
      }
      return { ok: true, json: async () => VENTAS_REPARTO_MOCK }
    })

    renderAppRepartidor('/repartidor')

    const tarjeta = await screen.findByText(
      'Av. Concha y Toro 1420, Puente Alto'
    )
    fireEvent.click(tarjeta)

    // Botones Llamar y WhatsApp con teléfono y mensaje del pedido
    const linkLlamar = await screen.findByRole('link', { name: /Llamar/i })
    expect(linkLlamar).toHaveAttribute('href', 'tel:+56944444444')

    const linkWhatsapp = screen.getByRole('link', { name: /WhatsApp/i })
    const hrefWa = linkWhatsapp.getAttribute('href') || ''
    expect(hrefWa).toContain('https://wa.me/56944444444?text=')
    expect(decodeURIComponent(hrefWa)).toContain('#EV-110')
    expect(decodeURIComponent(hrefWa)).toContain('Carlos Ruiz')

    // Intentar entregar cuando el backend falla: muestra error y mantiene botón Completar entrega
    fireEvent.click(screen.getByRole('button', { name: /Completar entrega/i }))
    fireEvent.click(
      screen.getByRole('button', { name: /Sí, marcar Entregado/i })
    )

    expect(
      await screen.findByText('No fue posible registrar la entrega en ms-venta.')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Completar entrega/i })
    ).toBeInTheDocument()
  })

  it('filtra pedidos por texto, muestra patente y pestañas móviles y cierra sesión limpiando token (REP-TC012, REP-TC013, REP-TC014)', async () => {
    GuardarToken('token-repartidor-test')
    const ventasDosEnRuta = [
      VENTAS_REPARTO_MOCK[0],
      {
        ...VENTAS_REPARTO_MOCK[0],
        id: 19,
        codigoVenta: 'EV-119',
        cliente: 'Rodrigo Méndez',
        direccion: 'Los Quillayes 890',
        comuna: 'La Florida',
        detalle: '1 (Cilindro gas licuado 45 kg x1)',
        items: [
          {
            codigoProducto: 'CL004',
            nombreProducto: 'Cilindro gas licuado 45 kg',
            precioUnitario: 45000,
            cantidad: 1,
            subtotal: 45000,
          },
        ],
      },
    ]

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/usuarios/rol/REPARTIDOR')) {
        return { ok: true, json: async () => REPARTIDORES_MOCK }
      }
      return { ok: true, json: async () => ventasDosEnRuta }
    })

    renderAppRepartidor('/repartidor')

    // Barra superior con patente del camión y barra inferior de pestañas móviles
    expect(await screen.findByText('KJ-WP-42')).toBeInTheDocument()
    const barraInferior = screen.getByLabelText('Navegación de repartidor')
    expect(
      within(barraInferior).getByRole('button', { name: /Mis Rutas/i })
    ).toBeInTheDocument()
    expect(
      within(barraInferior).getByRole('button', { name: /Por Tomar/i })
    ).toBeInTheDocument()
    expect(
      within(barraInferior).getByRole('button', { name: /Entregados/i })
    ).toBeInTheDocument()

    // Buscador filtra por cliente / código / producto
    const buscador = screen.getByLabelText('Buscar pedidos de reparto')
    fireEvent.change(buscador, { target: { value: 'Rodrigo' } })
    expect(
      screen.getByText('Los Quillayes 890, La Florida')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Av. Concha y Toro 1420, Puente Alto')
    ).not.toBeInTheDocument()

    // Cierre de sesión elimina token y sesión y redirige a /login
    fireEvent.click(screen.getByRole('button', { name: /Salir/i }))
    await waitFor(() => {
      expect(screen.getByText('Pantalla Login')).toBeInTheDocument()
    })
    expect(obtenerSesion()).toBeNull()
    expect(LeerToken()).toBeNull()
  })
})
