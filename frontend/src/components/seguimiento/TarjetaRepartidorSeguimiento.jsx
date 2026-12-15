const resolverDatosRepartidor = (pedido, repartidores = []) => {
  const nombre = pedido?.repartidor ? String(pedido.repartidor).trim() : ''
  if (!nombre) return null

  const clave = nombre.toLowerCase()
  const coincidenciaApi = repartidores.find(
    (r) => String(r.nombre || '').trim().toLowerCase() === clave
  )

  return {
    nombre,
    patente:
      coincidenciaApi?.patenteCamion ||
      pedido?.entrega?.patente_camion ||
      '',
    planta:
      pedido?.entrega?.planta ||
      coincidenciaApi?.comuna ||
      pedido?.comuna ||
      '',
    telefono:
      coincidenciaApi?.telefono ||
      pedido?.entrega?.telefono_repartidor ||
      '',
    vehiculo: 'Camión Reparto Gas El Volcán',
  }
}

export function TarjetaRepartidorSeguimiento({ pedido, repartidores = [] }) {
  const info = resolverDatosRepartidor(pedido, repartidores)
  const telefonoHref = info?.telefono
    ? `tel:${info.telefono.replace(/[^\d+]/g, '')}`
    : null

  return (
    <section className="flex h-full flex-col rounded-2xl border border-white/15 bg-[#0d2e4f]/85 p-5 text-white shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2.5 border-b border-white/15 pb-3.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#00A8E8]/35 bg-[#00A8E8]/15 text-[#00A8E8]"
          aria-hidden="true"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"
            />
          </svg>
        </div>
        <p className="m-0 text-xs font-bold uppercase tracking-wider text-[#00A8E8]">
          REPARTIDOR ASIGNADO
        </p>
      </div>

      <div className="mt-4 flex items-center gap-3.5">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#00A8E8]"
          aria-hidden="true"
        >
          <svg
            className="h-7 w-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.118a7.5 7.5 0 0115 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.5-1.632z"
            />
          </svg>
        </div>

        <div className="min-w-0">
          <h2 className="m-0 text-lg font-extrabold text-white">
            {info ? info.nombre : 'Por asignar'}
          </h2>

          {info ? (
            <p className="m-0 mt-1 text-xs text-white/70">{info.vehiculo}</p>
          ) : (
            <p className="m-0 mt-1 text-xs text-white/70">
              Aún no hay repartidor asignado a este pedido
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs sm:text-sm">
        <span className="text-white/70">
          Patente:{' '}
          <strong className="font-bold text-white">
            {info ? info.patente || 'No informada' : 'Por asignar'}
          </strong>
        </span>
        <span className="text-white/70">
          Planta:{' '}
          <strong className="font-bold text-white">
            {(info && info.planta) || pedido?.comuna || 'No informada'}
          </strong>
        </span>
      </div>

      <div className="mt-auto pt-4">
        {info && telefonoHref ? (
          <a
            href={telefonoHref}
            title={`Llamar a ${info.nombre} (${info.telefono})`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF4500] px-4 py-3 text-sm font-bold text-white no-underline shadow-lg transition hover:bg-[#e03d00]"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
              />
            </svg>
            <span>Llamar al Repartidor</span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white/45"
          >
            Llamar al Repartidor
          </button>
        )}
      </div>
    </section>
  )
}

export default TarjetaRepartidorSeguimiento
