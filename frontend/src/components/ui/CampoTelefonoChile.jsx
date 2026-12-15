import { Campo } from './Campo.jsx'
import {
  PREFIJO_TELEFONO_CHILE,
  extraerDigitosTelefonoChileno,
} from '../../utils/validaciones.js'

export function CampoTelefonoChile({
  id = 'telefono',
  etiqueta = 'Teléfono de Contacto',
  numero = '',
  alCambiarNumero,
  alPerderFoco,
  error = '',
  required = false,
  disabled = false,
}) {
  const claseBorde = error
    ? 'border-red-400/80 focus:border-red-400 focus:ring-red-400/25'
    : 'border-white/20 focus:border-[#00A8E8] focus:ring-[#00A8E8]/25'

  const manejarCambio = (e) => {
    alCambiarNumero(extraerDigitosTelefonoChileno(e.target.value))
  }

  return (
    <Campo id={id} etiqueta={etiqueta} variante="oscuro" error={error}>
      <div className="flex items-center gap-2">
        <span className="shrink-0 select-none text-sm font-semibold text-white/75">
          {PREFIJO_TELEFONO_CHILE}
        </span>

        <input
          id={id}
          name="telefonoNumero"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={8}
          value={numero}
          onChange={manejarCambio}
          onBlur={alPerderFoco}
          placeholder="12345678"
          aria-label="Número de teléfono (8 dígitos)"
          aria-invalid={Boolean(error)}
          required={required}
          disabled={disabled}
          className={`w-full flex-1 rounded-lg border bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/45 transition focus:ring-2 focus:outline-none disabled:opacity-60 ${claseBorde}`}
        />
      </div>
    </Campo>
  )
}

export default CampoTelefonoChile
