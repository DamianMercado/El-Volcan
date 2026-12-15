import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SesionProvider } from '../context/Sesion.jsx'
import { CarritoProvider } from '../context/Carrito.jsx'
import { Registro } from '../pages/Registro.jsx'
import { Productos } from '../pages/Productos.jsx'
import { CreacionPedido } from '../pages/CreacionPedido.jsx'
import { Pago } from '../pages/Pago.jsx'
import { PedidoCreado } from '../pages/PedidoCreado.jsx'
import { RutaPrivada } from '../components/layouts/Rutas.jsx'
import { guardarSesion } from '../utils/token.js'

const PRODUCTO_CON_STOCK = {
  id: 1,
  codigo: 'CL002',
  nombre: 'Cilindro gas licuado 11 kg',
  descripcion: 'Cilindro estándar 11 kg',
  precio: 23990,
  stock: 2,
  minimo: 10,
  categoria: 'Cilindros',
  imagen: '',
}

const PRODUCTO_SIN_STOCK = {
  id: 2,
  codigo: 'CL045',
  nombre: 'Cilindro gas licuado 45 kg',
  descripcion: 'Cilindro industrial 45 kg',
  precio: 45000,
  stock: 0,
  minimo: 10,
  categoria: 'Cilindros',
  imagen: '',
}

const llenarRegistroBase = () => {
  fireEvent.change(screen.getByLabelText('Nombre'), {
    target: { value: 'Camila' },
  })
  fireEvent.change(screen.getByLabelText('Apellido'), {
    target: { value: 'Rojas' },
  })
  fireEvent.change(screen.getByLabelText('Número de RUT'), {
    target: { value: '12345678' },
  })
  fireEvent.change(screen.getByLabelText('Dígito verificador del RUT'), {
    target: { value: '5' },
  })
  fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
    target: { value: '87654321' },
  })
  fireEvent.change(screen.getByLabelText('Calle y Número'), {
    target: { value: 'Av. Concha y Toro 1420' },
  })
  fireEvent.change(screen.getByLabelText('Comuna / Ciudad'), {
    target: { value: 'Puente Alto' },
  })
}

describe('Pruebas Unitarias Críticas - Rol Cliente (Registro, Catálogo, Carrito, Pedido, Pago y Seguridad)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('1. Registro bloquea envío cuando hay campos obligatorios vacíos (CLI-TC003)', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))

    expect(
      screen.getByText('Por favor, completa todos los campos obligatorios.')
    ).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('2. Registro valida correo inválido, contraseña menor a 6 caracteres y contraseñas distintas (CLI-TC004)', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    llenarRegistroBase()

    // Caso 1: Correo inválido
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'correo-sin-arroba' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave123' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), {
      target: { value: 'clave123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))
    expect(
      screen.getByText('Por favor, ingresa un correo electrónico válido.')
    ).toBeInTheDocument()

    // Caso 2: Contraseña menor a 6 caracteres
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'camila@el-volcan.com' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: '12345' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))
    expect(
      screen.getByText('La contraseña debe tener al menos 6 caracteres.')
    ).toBeInTheDocument()

    // Caso 3: Contraseñas distintas
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'clave123' },
    })
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), {
      target: { value: 'otraClave456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))
    expect(
      screen.getByText('Las contraseñas no coinciden.')
    ).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('3. Productos deshabilita el botón de compra cuando el stock es 0 y limita el carrito al stock disponible (CLI-TC008, CLI-TC010)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [PRODUCTO_CON_STOCK, PRODUCTO_SIN_STOCK],
    })

    render(
      <CarritoProvider>
        <MemoryRouter>
          <Productos />
        </MemoryRouter>
      </CarritoProvider>
    )

    expect(
      await screen.findByText('Cilindro gas licuado 45 kg')
    ).toBeInTheDocument()

    // Producto sin stock muestra botón "Sin Stock" deshabilitado
    const botonSinStock = screen.getByRole('button', { name: 'Sin Stock' })
    expect(botonSinStock).toBeDisabled()

    // Producto con stock=2 permite agregar 2 veces y al 3er intento bloquea y avisa
    const botonAgregar = screen.getByRole('button', {
      name: 'Agregar al Carrito',
    })
    expect(botonAgregar).toBeEnabled()

    fireEvent.click(botonAgregar) // 1 unidad
    fireEvent.click(botonAgregar) // 2 unidades (máximo)
    fireEvent.click(botonAgregar) // 3er intento bloqueado

    expect(
      screen.getByText(
        /Stock máximo disponible alcanzado para Cilindro gas licuado 11 kg \(2 unidades\)/i
      )
    ).toBeInTheDocument()

    const guardado = JSON.parse(localStorage.getItem('carrito_compras') || '[]')
    expect(guardado).toHaveLength(1)
    expect(guardado[0].cantidad).toBe(2)
  })

  it('4. CreacionPedido muestra estado vacío sin productos y alerta si falta método de pago o campos de despacho (CLI-TC011, CLI-TC012)', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    // Carrito vacío
    const { unmount } = render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <CreacionPedido />
        </MemoryRouter>
      </CarritoProvider>
    )

    expect(screen.getByText('Tu pedido está vacío')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Confirmar y Crear Pedido/i })
    ).not.toBeInTheDocument()
    unmount()

    // Carrito con producto pero sin método de pago y campos faltantes
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([{ producto: PRODUCTO_CON_STOCK, cantidad: 1 }])
    )

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <CreacionPedido />
        </MemoryRouter>
      </CarritoProvider>
    )

    const botonConfirmar = screen.getByRole('button', {
      name: /Confirmar y Crear Pedido/i,
    })
    const formulario = botonConfirmar.closest('form')

    // Sin método de pago
    fireEvent.submit(formulario)
    expect(
      screen.getByText(
        'Por favor, selecciona un método de pago antes de continuar.'
      )
    ).toBeInTheDocument()

    // Selecciona método pero deja nombre vacío
    fireEvent.click(screen.getByText('Pago al Repartidor'))
    fireEvent.submit(formulario)
    expect(
      screen.getByText(
        'Por favor, ingresa el nombre de la persona que recibe el pedido.'
      )
    ).toBeInTheDocument()

    // Completa nombre pero deja teléfono inválido
    fireEvent.change(screen.getByLabelText('Nombre y Apellido'), {
      target: { value: 'Juan Pérez' },
    })
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '1234' },
    })
    fireEvent.submit(formulario)
    expect(
      screen.getAllByText(
        'El teléfono debe tener exactamente 8 dígitos después de +56 9.'
      ).length
    ).toBeGreaterThan(0)

    // Completa teléfono pero deja calle vacía
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '87654321' },
    })
    fireEvent.submit(formulario)
    expect(
      screen.getByText(
        'Por favor, ingresa la calle y número de entrega del gas.'
      )
    ).toBeInTheDocument()

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('5. Pago Webpay procesa pago exitoso, vacía carrito y navega al comprobante con códigos de autorización (CLI-TC014)', async () => {
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([{ producto: PRODUCTO_CON_STOCK, cantidad: 1 }])
    )
    localStorage.setItem(
      'ultimo_pedido_creado',
      JSON.stringify({
        id: 215,
        codigo: 'EVR-215',
        cliente: 'Damian Mercado',
        email: 'damian@el-volcan.com',
        direccion: 'Av. Concha y Toro 1420, Puente Alto',
        total: 23990,
        metodoPago: 'pagar_ahora',
        subMetodoPago: 'webpay',
        estadoPago: 'pendiente',
        items: [{ producto: PRODUCTO_CON_STOCK, cantidad: 1, subtotal: 23990 }],
      })
    )

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 99,
        idVenta: 215,
        montoPago: 23990,
        metodoPago: 'webpay_debito',
        estadoPago: 'PAGADO',
        codigoTransaccion: 'TRX-WEBPAY-777',
        codigoAutorizacion: 'AUT-WEBPAY-888',
        tarjetaTerminacion: '0001',
      }),
    })

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/pago']}>
          <Routes>
            <Route path="/pago" element={<Pago />} />
            <Route path="/pedido-creado" element={<PedidoCreado />} />
          </Routes>
        </MemoryRouter>
      </CarritoProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /Pagar \$23\.990/i }))

    expect(
      await screen.findByText(/AUT-WEBPAY-888\s*\/\s*TRX-WEBPAY-777/i)
    ).toBeInTheDocument()
    expect(
      JSON.parse(localStorage.getItem('carrito_compras') || '[]')
    ).toHaveLength(0)
  })

  it('6. Pago Webpay al simular fallo muestra rechazo bancario sin registrar cobro en el backend (CLI-TC015)', async () => {
    vi.useFakeTimers()
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    localStorage.setItem(
      'ultimo_pedido_creado',
      JSON.stringify({
        id: 216,
        codigo: 'EVNR-216',
        cliente: 'Cliente Invitado',
        email: 'invitado@correo.cl',
        direccion: 'Av. Central 500, Puente Alto',
        total: 23990,
        metodoPago: 'pagar_ahora',
        subMetodoPago: 'webpay',
        estadoPago: 'pendiente',
        items: [{ producto: PRODUCTO_CON_STOCK, cantidad: 1, subtotal: 23990 }],
      })
    )

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/pago']}>
          <Pago />
        </MemoryRouter>
      </CarritoProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Simular Fallo' }))

    await act(async () => {
      vi.advanceTimersByTime(1100)
    })

    expect(
      screen.getByText(
        /Transacción rechazada por el banco emisor\. No se realizó ningún cobro a su tarjeta\./i
      )
    ).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('7. CreacionPedido con pago al repartidor (efectivo) omite Webpay, limpia el carrito y muestra el comprobante (CLI-TC016)', async () => {
    vi.useFakeTimers()
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([{ producto: PRODUCTO_CON_STOCK, cantidad: 1 }])
    )

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 220,
        codigoVenta: 'EVNR-220',
        cliente: 'Juan Pérez',
        direccion: 'Av. Concha y Toro 1420, Puente Alto',
        comuna: 'Puente Alto',
        total: 23990,
        metodoPago: 'repartidor',
        subMetodoPago: 'efectivo',
        estadoVenta: 'PENDIENTE',
        estadoPago: 'PENDIENTE',
        items: [
          {
            codigoProducto: 'CL002',
            nombreProducto: 'Cilindro gas licuado 11 kg',
            precioUnitario: 23990,
            cantidad: 1,
            subtotal: 23990,
          },
        ],
      }),
    })

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <Routes>
            <Route path="/creacion-pedido" element={<CreacionPedido />} />
            <Route path="/pago" element={<div>Pasarela Webpay</div>} />
            <Route path="/pedido-creado" element={<PedidoCreado />} />
          </Routes>
        </MemoryRouter>
      </CarritoProvider>
    )

    fireEvent.change(screen.getByLabelText('Nombre y Apellido'), {
      target: { value: 'Juan Pérez' },
    })
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '87654321' },
    })
    fireEvent.change(screen.getByLabelText('Calle y Número de Entrega'), {
      target: { value: 'Av. Concha y Toro 1420' },
    })
    fireEvent.click(screen.getByText('Pago al Repartidor'))

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: /Confirmar y Crear Pedido/i })
      )
    })

    expect(
      screen.getByText('¡Pedido #EVNR-220 creado con éxito!')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Redirigiendo a tu comprobante...')
    ).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(1500)
    })

    expect(screen.getAllByText('EVNR-220').length).toBeGreaterThan(0)
    expect(screen.queryByText('Pasarela Webpay')).not.toBeInTheDocument()
    expect(
      JSON.parse(localStorage.getItem('carrito_compras') || '[]')
    ).toHaveLength(0)
  })

  it('8. RutaPrivada bloquea a un cliente autenticado de /administradora y /repartidor y lo redirige a Inicio (CLI-TC019)', async () => {
    guardarSesion({
      id: 4,
      nombres: 'Cliente',
      apellidos: 'Prueba',
      email: 'cliente@el-volcan.com',
      rol: 'cliente',
    })

    const { unmount } = render(
      <SesionProvider>
        <MemoryRouter initialEntries={['/administradora']}>
          <Routes>
            <Route path="/" element={<div>Vista Inicio Cliente</div>} />
            <Route element={<RutaPrivada roles={['admin']} />}>
              <Route path="/administradora" element={<div>Panel Admin</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SesionProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Vista Inicio Cliente')).toBeInTheDocument()
    })
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument()
    unmount()

    render(
      <SesionProvider>
        <MemoryRouter initialEntries={['/repartidor']}>
          <Routes>
            <Route path="/" element={<div>Vista Inicio Cliente</div>} />
            <Route element={<RutaPrivada roles={['repartidor']} />}>
              <Route path="/repartidor" element={<div>Vista Repartidor</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SesionProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Vista Inicio Cliente')).toBeInTheDocument()
    })
    expect(screen.queryByText('Vista Repartidor')).not.toBeInTheDocument()
  })
})
