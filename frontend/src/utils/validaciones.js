export const PREFIJO_TELEFONO_CHILE = '+56 9'

export const limpiarCuerpoRut = (valor) =>
  String(valor || '')
    .replace(/\D/g, '')
    .slice(0, 8)

export const formatearCuerpoRut = (valor) => {
  const digitos = limpiarCuerpoRut(valor)
  if (!digitos) return ''
  return digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export const limpiarDvRut = (valor) =>
  String(valor || '')
    .replace(/[^0-9kK]/g, '')
    .toUpperCase()
    .slice(0, 1)

export const separarRut = (valorCompleto) => {
  const texto = String(valorCompleto || '').trim()
  if (!texto) return { cuerpo: '', dv: '' }

  if (texto.includes('-')) {
    const [parteCuerpo, parteDv = ''] = texto.split('-')
    return {
      cuerpo: limpiarCuerpoRut(parteCuerpo),
      dv: limpiarDvRut(parteDv),
    }
  }

  const limpio = texto.replace(/[^0-9kK]/g, '').toUpperCase()
  if (limpio.length > 8) {
    return {
      cuerpo: limpiarCuerpoRut(limpio.slice(0, -1)),
      dv: limpiarDvRut(limpio.slice(-1)),
    }
  }

  return {
    cuerpo: limpiarCuerpoRut(limpio),
    dv: '',
  }
}

export const calcularDvRut = (cuerpo) => {
  const digitos = limpiarCuerpoRut(cuerpo)
  if (!digitos) return ''

  let suma = 0
  let multiplicador = 2

  for (let i = digitos.length - 1; i >= 0; i--) {
    suma += Number(digitos[i]) * multiplicador
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1
  }

  const resto = 11 - (suma % 11)
  if (resto === 11) return '0'
  if (resto === 10) return 'K'
  return String(resto)
}

export const validarRutChileno = (cuerpo, dv) => {
  const cuerpoLimpio = limpiarCuerpoRut(cuerpo)
  const dvLimpio = limpiarDvRut(dv)

  if (!cuerpoLimpio && !dvLimpio) {
    return { valido: false, mensaje: 'Ingresa tu RUT completo.' }
  }

  if (cuerpoLimpio.length < 7 || cuerpoLimpio.length > 8) {
    return {
      valido: false,
      mensaje: 'El número del RUT debe tener entre 7 y 8 dígitos.',
    }
  }

  if (Number(cuerpoLimpio) <= 0) {
    return { valido: false, mensaje: 'El RUT ingresado no es válido.' }
  }

  if (!dvLimpio) {
    return {
      valido: false,
      mensaje: 'Ingresa el dígito verificador (0-9 o K).',
    }
  }

  const dvEsperado = calcularDvRut(cuerpoLimpio)
  if (dvLimpio !== dvEsperado) {
    return {
      valido: false,
      mensaje: 'El dígito verificador no corresponde al RUT ingresado.',
    }
  }

  return { valido: true, mensaje: '' }
}

export const formatearRutEnvio = (cuerpo, dv) => {
  const cuerpoLimpio = limpiarCuerpoRut(cuerpo)
  const dvLimpio = limpiarDvRut(dv)
  if (!cuerpoLimpio || !dvLimpio) return ''
  return `${cuerpoLimpio}-${dvLimpio}`
}

export const extraerDigitosTelefonoChileno = (valor) => {
  let soloDigitos = String(valor || '').replace(/\D/g, '')
  if (soloDigitos.startsWith('569') && soloDigitos.length > 8) {
    soloDigitos = soloDigitos.slice(3)
  } else if (soloDigitos.startsWith('56') && soloDigitos.length > 8) {
    soloDigitos = soloDigitos.slice(2)
    if (soloDigitos.startsWith('9') && soloDigitos.length > 8) {
      soloDigitos = soloDigitos.slice(1)
    }
  } else if (soloDigitos.startsWith('9') && soloDigitos.length === 9) {
    soloDigitos = soloDigitos.slice(1)
  }
  return soloDigitos.slice(0, 8)
}

export const validarTelefonoChileno = (valor) => {
  const digitos = extraerDigitosTelefonoChileno(valor)
  if (!digitos) {
    return { valido: false, mensaje: 'Ingresa tu número de teléfono.' }
  }
  if (digitos.length !== 8) {
    return {
      valido: false,
      mensaje: 'El teléfono debe tener exactamente 8 dígitos después de +56 9.',
    }
  }
  return { valido: true, mensaje: '' }
}

export const formatearTelefonoChileno = (valor) => {
  const digitos = extraerDigitosTelefonoChileno(valor)
  if (!digitos) return ''
  if (digitos.length <= 4) {
    return `${PREFIJO_TELEFONO_CHILE} ${digitos}`
  }
  return `${PREFIJO_TELEFONO_CHILE} ${digitos.slice(0, 4)} ${digitos.slice(4)}`
}
