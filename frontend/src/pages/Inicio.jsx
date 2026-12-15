import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BloqueEsqueleto } from '../components/ui/Esqueleto.jsx'

const bannerDespacho =
  'https://res.cloudinary.com/hsr9lgyw/image/upload/banner-despacho.jpg'

export function Inicio() {
  const navigate = useNavigate()
  const [cargandoBanner, setCargandoBanner] = useState(true)

  const verificarImagenCargada = useCallback((img) => {
    if (img?.complete) {
      setCargandoBanner(false)
    }
  }, [])

  return (
    <div className="flex w-full flex-1 flex-col bg-[#0A2540]">
      <button
        type="button"
        className="relative block w-full cursor-pointer border-0 bg-transparent p-0 leading-none"
        onClick={() => navigate('/productos')}
        aria-label="Haz tu pedido online"
      >
        {cargandoBanner && (
          <div className="flex aspect-video max-h-[calc(100vh-64px)] w-full flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
            <BloqueEsqueleto
              variante="oscuro"
              className="h-full w-full rounded-xl lg:rounded-2xl"
            />
          </div>
        )}
        <img
          ref={verificarImagenCargada}
          src={bannerDespacho}
          alt="El Volcán: despacho a domicilio de cilindros de gas, reguladores y mangueras"
          onLoad={() => setCargandoBanner(false)}
          onError={() => setCargandoBanner(false)}
          className={`h-auto w-full object-contain transition-opacity duration-300 ${
            cargandoBanner
              ? 'pointer-events-none absolute inset-0 opacity-0'
              : 'block opacity-100'
          }`}
        />
      </button>
    </div>
  )
}

export const Home = Inicio
export default Inicio
