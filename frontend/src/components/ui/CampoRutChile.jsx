import { useRef } from 'react'
import { Campo } from './Campo.jsx'
import {
  limpiarCuerpoRut,
  formatearCuerpoRut,
  limpiarDvRut,
  separarRut,
} from '../../utils/validaciones.js'

export function CampoRutChile({
  id = 'rut',
  etiqueta = 'RUT',
  cuerpo = '',
  dv = '',
  alCambiarCuerpo,
  alCambiarDv,
  alPerderFoco,
  error = '',
  required = false,
  disabled = false,
}) {
  const dvRef = useRef(null)

  const claseBorde = error
    ? 'border-red-400/80 focus:border-red-400 focus:ring-red-400/25'
    : 'border-white/20 focus:border-[#00A8E8] focus:ring-[#00A8E8]/25'

  const manejarCambioCuerpo = (e) => {
    const raw = e.target.value
    if (raw.includes('-')) {
      const { cuerpo: nuevoCuerpo, dv: nuevoDv } = separarRut(raw)
      alCambiarCuerpo(nuevoCuerpo)
      if (nuevoDv) {
        alCambiarDv(nuevoDv)
      }
      return
    }
    alCambiarCuerpo(limpiarCuerpoRut(raw))
  }

  const manejarTeclaCuerpo = (e) => {
    if (e.key === '-') {
      e.preventDefault()
      dvRef.current?.focus()
    }
  }

  const manejarCambioDv = (e) => {
    alCambiarDv(limpiarDvRut(e.target.value))
  }

  return (
    <Campo id={`${id}-cuerpo`} etiqueta={etiqueta} variante="oscuro" error={error}>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-cuerpo`}
          name="rutCuerpo"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          value={formatearCuerpoRut(cuerpo)}
          onChange={manejarCambioCuerpo}
          onKeyDown={manejarTeclaCuerpo}
          onBlur={alPerderFoco}
          placeholder="12.345.678"
          aria-label="Número de RUT"
          aria-invalid={Boolean(error)}
          required={required}
          disabled={disabled}
          className={`w-full flex-1 rounded-lg border bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/45 transition focus:ring-2 focus:outline-none disabled:opacity-60 ${claseBorde}`}
        />

        <span
          className="shrink-0 select-none text-base font-bold text-white/75"
          aria-hidden="true"
        >
          -
        </span>

        <input
          ref={dvRef}
          id={`${id}-dv`}
          name="rutDv"
          type="text"
          autoComplete="off"
          maxLength={1}
          value={dv}
          onChange={manejarCambioDv}
          onBlur={alPerderFoco}
          placeholder="5"
          aria-label="Dígito verificador del RUT"
          aria-invalid={Boolean(error)}
          required={required}
          disabled={disabled}
          className={`w-14 shrink-0 rounded-lg border bg-white/10 px-2.5 py-2.5 text-center text-sm font-semibold uppercase text-white placeholder-white/45 transition focus:ring-2 focus:outline-none disabled:opacity-60 ${claseBorde}`}
        />
      </div>
    </Campo>
  )
}

export default CampoRutChile
