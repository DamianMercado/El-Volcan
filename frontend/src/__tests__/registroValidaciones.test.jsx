import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Registro } from '../pages/Registro.jsx'
import { IniciarSesion } from '../pages/IniciarSesion.jsx'
import { CreacionPedido } from '../pages/CreacionPedido.jsx'
import { SesionProvider } from '../context/Sesion.jsx'
import { CarritoProvider } from '../context/Carrito.jsx'
import { RutaPublica } from '../components/layouts/Rutas.jsx'
import { guardarSesion } from '../utils/token.js'
import {
  calcularDvRut,
  formatearCuerpoRut,
  validarRutChileno,
  formatearRutEnvio,
  validarTelefonoChileno,
  formatearTelefonoChileno,
  extraerDigitosTelefonoChileno,
} from '../utils/validaciones.js'

const llenarCamposBase = () => {
  fireEvent.change(screen.getByLabelText('Nombre'), {
    target: { value: 'Camila' },
  })
  fireEvent.change(screen.getByLabelText('Apellido'), {
    target: { value: 'Rojas' },
  })
  fireEvent.change(screen.getByLabelText('Calle y Número'), {
    target: { value: 'Av. Concha y Toro 1420' },
  })
  fireEvent.change(screen.getByLabelText('Comuna / Ciudad'), {
    target: { value: 'Puente Alto' },
  })
  fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
    target: { value: 'camila@el-volcan.com' },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'clave123' },
  })
  fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), {
    target: { value: 'clave123' },
  })
}

describe('Validaciones de RUT chileno y teléfono (+56 9) en Registro', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('valida correctamente el dígito verificador Módulo 11 (incluyendo 0 y K) y teléfonos de 8 dígitos', () => {
    expect(calcularDvRut('12345678')).toBe('5')
    expect(calcularDvRut('11111117')).toBe('0')
    expect(calcularDvRut('11111112')).toBe('K')

    expect(validarRutChileno('12345678', '5').valido).toBe(true)
    expect(validarRutChileno('11111112', 'k').valido).toBe(true)
    expect(validarRutChileno('12345678', '9').valido).toBe(false)
    expect(validarRutChileno('12345', '5').valido).toBe(false)
    expect(validarRutChileno('00000000', '0').valido).toBe(false)
    expect(formatearRutEnvio('11111112', 'k')).toBe('11111112-K')

    expect(extraerDigitosTelefonoChileno('+56 9 8765 4321')).toBe('87654321')
    expect(validarTelefonoChileno('87654321').valido).toBe(true)
    expect(validarTelefonoChileno('876543').valido).toBe(false)
    expect(formatearTelefonoChileno('87654321')).toBe('+56 9 8765 4321')
  })

  it('formatea puntos del RUT automáticamente al escribir y muestra +56 9 y el guion como texto fijo', () => {
    expect(formatearCuerpoRut('1234')).toBe('1.234')
    expect(formatearCuerpoRut('1234567')).toBe('1.234.567')
    expect(formatearCuerpoRut('12345678')).toBe('12.345.678')

    render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    const inputCuerpo = screen.getByLabelText('Número de RUT')
    const inputDv = screen.getByLabelText('Dígito verificador del RUT')
    const guion = screen.getByText('-')
    const textoPrefijo = screen.getByText('+56 9')
    const inputTelefono = screen.getByLabelText('Número de teléfono (8 dígitos)')

    expect(inputCuerpo).toBeInTheDocument()
    expect(guion.tagName).toBe('SPAN')
    expect(inputDv).toBeInTheDocument()
    expect(textoPrefijo.tagName).toBe('SPAN')
    expect(inputTelefono).toHaveAttribute('maxlength', '8')

    fireEvent.change(inputCuerpo, { target: { value: '12345678' } })
    expect(inputCuerpo).toHaveValue('12.345.678')
  })

  it('bloquea el envío cuando el RUT o el teléfono de 8 dígitos son inválidos', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    llenarCamposBase()

    // RUT inválido (12345678-9 tiene DV incorrecto; el correcto es 5)
    fireEvent.change(screen.getByLabelText('Número de RUT'), {
      target: { value: '12345678' },
    })
    fireEvent.change(screen.getByLabelText('Dígito verificador del RUT'), {
      target: { value: '9' },
    })
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '87654321' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))
    expect(
      screen.getAllByText(
        'El dígito verificador no corresponde al RUT ingresado.'
      ).length
    ).toBeGreaterThan(0)
    expect(fetchSpy).not.toHaveBeenCalled()

    // Corregir RUT pero dejar teléfono incompleto (6 dígitos)
    fireEvent.change(screen.getByLabelText('Dígito verificador del RUT'), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '123456' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))
    expect(
      screen.getAllByText(
        'El teléfono debe tener exactamente 8 dígitos después de +56 9.'
      ).length
    ).toBeGreaterThan(0)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('envía el RUT unido con guion y el teléfono combinado con +56 9 cuando los datos son válidos', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ id: 10, token: 'jwt-ok' }),
    })

    render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    llenarCamposBase()
    fireEvent.change(screen.getByLabelText('Número de RUT'), {
      target: { value: '12.345.678' },
    })
    fireEvent.change(screen.getByLabelText('Dígito verificador del RUT'), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByLabelText('Número de teléfono (8 dígitos)'), {
      target: { value: '8765-4321' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    const [, opciones] = fetchSpy.mock.calls[0]
    const payload = JSON.parse(opciones.body)
    expect(payload.rut).toBe('12345678-5')
    expect(payload.telefono).toBe('+56 9 8765 4321')

    expect(
      await screen.findByText('¡Cuenta creada con éxito!')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Redirigiendo al inicio de sesión...')
    ).toBeInTheDocument()
  })

  it('muestra confirmación de inicio de sesión exitoso antes de redirigir en RutaPublica', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 4,
        nombreUsuario: 'Cliente Usuario',
        email: 'cliente@el-volcan.com',
        rol: 'CLIENTE',
        token: 'jwt-valido-123',
      }),
    })

    render(
      <SesionProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<RutaPublica />}>
              <Route path="/login" element={<IniciarSesion />} />
            </Route>
            <Route path="/productos" element={<div>Catálogo</div>} />
          </Routes>
        </MemoryRouter>
      </SesionProvider>
    )

    fireEvent.change(screen.getByPlaceholderText('tu@correo.com'), {
      target: { value: 'cliente@el-volcan.com' },
    })
    fireEvent.change(screen.getByPlaceholderText('Contraseña'), {
      target: { value: 'cliente123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))

    expect(
      await screen.findByText('¡Inicio de sesión exitoso!')
    ).toBeInTheDocument()
    expect(
      screen.getByText('¡Bienvenido, Cliente Usuario! Redirigiendo...')
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sesión iniciada' })).toBeDisabled()
  })

  it('muestra confirmación de pedido creado y redirigiendo a pagar en línea al elegir Webpay', async () => {
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([
        {
          producto: {
            id: 1,
            codigo: 'CL002',
            nombre: 'Cilindro gas licuado 11 kg',
            precio: 23990,
          },
          cantidad: 1,
        },
      ])
    )

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 25,
        codigoVenta: 'EV-125',
        cliente: 'Juan Pérez',
        direccion: 'Av. Concha y Toro 1420, Puente Alto',
        comuna: 'Puente Alto',
        total: 23990,
        metodoPago: 'pagar_ahora',
        estadoVenta: 'PENDIENTE',
        estadoPago: 'PENDIENTE',
        items: [],
      }),
    })

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <Routes>
            <Route path="/creacion-pedido" element={<CreacionPedido />} />
            <Route path="/pago" element={<div>Pasarela Pago</div>} />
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
    fireEvent.click(screen.getByText('Pagar Ahora (En Línea)'))
    fireEvent.click(
      screen.getByRole('button', { name: /Confirmar y Crear Pedido/i })
    )

    expect(
      await screen.findByText('¡Pedido #EV-125 creado con éxito!')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Redirigiendo a pagar en línea...')
    ).toBeInTheDocument()
  })

  it('muestra Comuna / Ciudad como lista desplegable agrupada por regiones y ciudades de Chile en Registro y Despacho', () => {
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([
        {
          producto: {
            id: 1,
            codigo: 'CL002',
            nombre: 'Cilindro gas licuado 11 kg',
            precio: 23990,
          },
          cantidad: 1,
        },
      ])
    )

    const { unmount } = render(
      <MemoryRouter>
        <Registro />
      </MemoryRouter>
    )

    const selectRegistro = screen.getByLabelText('Comuna / Ciudad')
    expect(selectRegistro.tagName).toBe('SELECT')
    expect(
      selectRegistro.querySelector(
        'optgroup[label="Región Metropolitana de Santiago"]'
      )
    ).not.toBeNull()
    expect(
      selectRegistro.querySelector('optgroup[label="Región de Valparaíso"]')
    ).not.toBeNull()
    expect(
      selectRegistro.querySelector('option[value="Puente Alto"]')
    ).not.toBeNull()
    expect(
      selectRegistro.querySelector('option[value="Viña del Mar"]')
    ).not.toBeNull()
    expect(
      selectRegistro.querySelector('option[value="Punta Arenas"]')
    ).not.toBeNull()
    unmount()

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <CreacionPedido />
        </MemoryRouter>
      </CarritoProvider>
    )

    const selectDespacho = screen.getByLabelText('Comuna / Ciudad')
    expect(selectDespacho.tagName).toBe('SELECT')
    expect(selectDespacho).toHaveValue('Puente Alto')
    fireEvent.change(selectDespacho, { target: { value: 'Concepción' } })
    expect(selectDespacho).toHaveValue('Concepción')
  })

  it('oculta los campos de despacho para usuarios con sesión activa y los muestra al pulsar Editar datos de despacho', () => {
    guardarSesion({
      id: 4,
      idUsuario: 4,
      nombres: 'Damian',
      apellidos: 'Mercado',
      email: 'damian@el-volcan.com',
      rut: '12.345.678-5',
      telefono: '+56 9 8765 4321',
      direccion: 'Av. Concha y Toro 1420',
      comuna: 'Puente Alto',
      rol: 'cliente',
    })
    localStorage.setItem(
      'carrito_compras',
      JSON.stringify([
        {
          producto: {
            id: 1,
            codigo: 'CL002',
            nombre: 'Cilindro gas licuado 11 kg',
            precio: 23990,
          },
          cantidad: 1,
        },
      ])
    )

    render(
      <CarritoProvider>
        <MemoryRouter initialEntries={['/creacion-pedido']}>
          <CreacionPedido />
        </MemoryRouter>
      </CarritoProvider>
    )

    // No muestra banner de invitado ni los inputs de despacho por defecto
    expect(screen.queryByText(/¿Tienes cuenta\?/i)).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('Calle y Número de Entrega')
    ).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('Indicaciones para el repartidor (Opcional)')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/Av\. Concha y Toro 1420, Puente Alto/i)
    ).toBeInTheDocument()

    // Al pulsar Editar datos de despacho aparecen los campos precargados
    fireEvent.click(
      screen.getByRole('button', { name: /Editar datos de despacho/i })
    )
    expect(
      screen.getByLabelText('Calle y Número de Entrega')
    ).toHaveValue('Av. Concha y Toro 1420')
    expect(
      screen.getByLabelText('Indicaciones para el repartidor (Opcional)')
    ).toBeInTheDocument()

    // Al volver a usar los datos de la cuenta se vuelven a ocultar
    fireEvent.click(
      screen.getByRole('button', { name: /Usar datos de mi cuenta/i })
    )
    expect(
      screen.queryByLabelText('Calle y Número de Entrega')
    ).not.toBeInTheDocument()
  })
})
