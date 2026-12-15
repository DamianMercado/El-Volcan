import { Campo } from '../ui/Campo'
import { CampoTelefonoChile } from '../ui/CampoTelefonoChile'
import { CampoComunaChile } from '../ui/CampoComunaChile'
import { extraerDigitosTelefonoChileno } from '../../utils/validaciones'

const estiloInputOscuro =
  'w-full rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/45 outline-none focus:border-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/25'

export function FormularioDespacho({
  nombreCliente,
  alCambiarNombre,
  telefonoCliente,
  alCambiarTelefono,
  errorTelefono = '',
  alPerderFocoTelefono,
  direccion1,
  alCambiarDireccion1,
  direccion2,
  alCambiarDireccion2,
  comuna,
  alCambiarComuna,
}) {
  return (
    <div className="flex flex-col gap-3.5 pt-1">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Campo
          id="nombre-cliente"
          etiqueta="Nombre y Apellido"
          variante="oscuro"
        >
          <input
            type="text"
            id="nombre-cliente"
            placeholder="Ej: Juan Pérez"
            value={nombreCliente}
            onChange={(e) => alCambiarNombre(e.target.value)}
            className={estiloInputOscuro}
            required
          />
        </Campo>

        <CampoTelefonoChile
          id="telefono-cliente"
          etiqueta="Teléfono de Contacto"
          numero={extraerDigitosTelefonoChileno(telefonoCliente)}
          alCambiarNumero={alCambiarTelefono}
          alPerderFoco={alPerderFocoTelefono}
          error={errorTelefono}
          required
        />
      </div>

      <Campo
        id="direccion-1"
        etiqueta="Calle y Número de Entrega"
        variante="oscuro"
      >
        <input
          type="text"
          id="direccion-1"
          placeholder="Ej: Av. Concha y Toro 1420"
          value={direccion1}
          onChange={(e) => alCambiarDireccion1(e.target.value)}
          className={estiloInputOscuro}
          required
        />
      </Campo>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Campo
          id="direccion-2"
          etiqueta="Depto / Block (Opcional)"
          variante="oscuro"
        >
          <input
            type="text"
            id="direccion-2"
            placeholder="Ej: Depto 302, Torre B"
            value={direccion2}
            onChange={(e) => alCambiarDireccion2(e.target.value)}
            className={estiloInputOscuro}
          />
        </Campo>

        <CampoComunaChile
          id="comuna-despacho"
          name="comuna"
          etiqueta="Comuna / Ciudad"
          value={comuna}
          onChange={(e) => alCambiarComuna(e.target.value)}
          variante="oscuro"
          required
        />
      </div>
    </div>
  )
}

export default FormularioDespacho
