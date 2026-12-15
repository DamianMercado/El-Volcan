import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../../context/Sesion.jsx'
import { Navbar } from './Navbar'
import { Footer } from './Footer'

export const Layout = () => {
  const { pathname } = useLocation()
  const { usuario } = useSesion()

  const rol = String(usuario?.rol || usuario?.perfil || '').toLowerCase()
  const esRepartidor = rol === 'repartidor'
  const esAdmin = rol === 'admin'
  const esRutaAdmin =
    pathname === '/administradora' || pathname.startsWith('/administradora/')

  // El repartidor opera únicamente en su ruta aislada (/repartidor), sin acceso a la tienda
  if (esRepartidor) {
    return <Navigate to="/repartidor" replace />
  }

  // La administradora opera únicamente en las rutas de administración (/administradora/*)
  if (esAdmin && !esRutaAdmin) {
    return <Navigate to="/administradora" replace />
  }

  // En la pasarela de Webpay Plus (/pago) se muestra la interfaz externa oficial de Transbank
  if (pathname === '/pago') {
    return <Outlet />
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      {!esRutaAdmin && <Footer />}
    </div>
  )
}

export default Layout
