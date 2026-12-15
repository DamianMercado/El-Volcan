import { Link } from 'react-router-dom'

export function TarjetaDireccionCuenta({
  usuario,
  editandoDespacho = false,
  alAlternarEdicion,
  cargandoPerfil = false,
}) {
  // Usuario sin sesión: ofrece iniciar sesión o ingresar datos manualmente
  if (!usuario) {
    return (
      <div className="mb-2 rounded-lg border border-[#00A8E8]/35 bg-[#00A8E8]/10 px-4 py-3 text-xs text-white/90">
        ¿Tienes cuenta?{' '}
        <Link
          to="/login"
          className="font-bold text-[#00A8E8] underline hover:text-white"
        >
          Inicia sesión aquí
        </Link>{' '}
        para autocompletar tu dirección. O ingresa tus datos a continuación:
      </div>
    )
  }

  const nombreCompleto =
    `${usuario.nombres || usuario.nombre || ''} ${usuario.apellidos || usuario.apellido || ''}`.trim() ||
    usuario.nombreUsuario ||
    'Cliente El Volcán'

  const tieneDireccion = Boolean(usuario.direccion && String(usuario.direccion).trim())

  return (
    <div className="rounded-xl border border-[#00A8E8]/40 bg-white/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="m-0 text-sm font-bold text-white">
            Datos de despacho de tu cuenta
          </p>
          <p className="mt-0.5 mb-0 text-xs text-white/65">
            {editandoDespacho
              ? 'Modifica los campos debajo si deseas recibir este pedido en otra dirección o contacto.'
              : 'Usaremos automáticamente los datos guardados en tu perfil registrado.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => alAlternarEdicion?.(!editandoDespacho)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            editandoDespacho
              ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
              : 'border border-[#00A8E8]/50 bg-[#00A8E8]/15 text-[#00A8E8] hover:bg-[#00A8E8]/25 hover:text-white'
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            {editandoDespacho ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            )}
          </svg>
          <span>
            {editandoDespacho
              ? 'Usar datos de mi cuenta'
              : 'Editar datos de despacho'}
          </span>
        </button>
      </div>

      {!editandoDespacho && (
        <div className="mt-3 rounded-lg border border-white/10 bg-[#0A2540]/60 p-3.5">
          {cargandoPerfil ? (
            <p className="m-0 text-xs text-white/70">
              Cargando datos de despacho registrados en tu cuenta...
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00A8E8]">
                  Cliente
                </span>
                <span className="font-semibold text-white">
                  {nombreCompleto}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00A8E8]">
                  Teléfono
                </span>
                <span className="font-semibold text-white">
                  {usuario.telefono || 'No especificado'}
                </span>
              </div>
              {usuario.rut && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00A8E8]">
                    RUT
                  </span>
                  <span className="font-semibold text-white">{usuario.rut}</span>
                </div>
              )}
              {(usuario.email || usuario.correo) && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00A8E8]">
                    Correo Electrónico
                  </span>
                  <span className="font-semibold text-white">
                    {usuario.email || usuario.correo}
                  </span>
                </div>
              )}
              <div className="sm:col-span-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#00A8E8]">
                  Dirección de Entrega
                </span>
                {tieneDireccion ? (
                  <span className="font-bold text-white">
                    {usuario.direccion}
                    {usuario.depto ? `, Depto/Block ${usuario.depto}` : ''},{' '}
                    {usuario.comuna || 'Santiago'}
                  </span>
                ) : (
                  <span className="text-amber-300">
                    Sin dirección guardada · Pulsa «Editar datos de despacho»
                    para ingresarla.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default TarjetaDireccionCuenta
