import { Campo } from './Campo.jsx'
import {
  REGIONES_CHILE,
  TODAS_LAS_CIUDADES_CHILE,
} from '../../utils/regionesChile.js'

export function CampoComunaChile({
  id = 'comuna',
  name = 'comuna',
  etiqueta = 'Comuna / Ciudad',
  value = '',
  onChange,
  variante = 'oscuro',
  required = false,
  disabled = false,
  error = '',
  className = '',
}) {
  const esOscuro = variante === 'oscuro' || variante === 'dark'
  const claseGrupo = esOscuro
    ? 'bg-[#071b30] font-bold text-[#00A8E8]'
    : 'bg-slate-100 font-bold text-[#1d3963]'
  const claseOpcion = esOscuro
    ? 'bg-[#0A2540] font-normal text-white'
    : 'bg-white font-normal text-slate-900'

  const valorLimpio = String(value || '').trim()
  const mostrarValorPersonalizado =
    Boolean(valorLimpio) && !TODAS_LAS_CIUDADES_CHILE.has(valorLimpio)

  return (
    <Campo
      id={id}
      name={name}
      as="select"
      etiqueta={etiqueta}
      value={value}
      onChange={onChange}
      variante={variante}
      required={required}
      disabled={disabled}
      error={error}
      className={className}
    >
      <option value="" className={claseOpcion}>
        Selecciona una región / ciudad de Chile...
      </option>
      {mostrarValorPersonalizado && (
        <option value={valorLimpio} className={claseOpcion}>
          {valorLimpio}
        </option>
      )}
      {REGIONES_CHILE.map((grupo) => (
        <optgroup
          key={grupo.region}
          label={grupo.region}
          className={claseGrupo}
        >
          {grupo.ciudades.map((ciudad) => (
            <option
              key={`${grupo.region}-${ciudad}`}
              value={ciudad}
              className={claseOpcion}
            >
              {ciudad}
            </option>
          ))}
        </optgroup>
      ))}
    </Campo>
  )
}

export default CampoComunaChile
