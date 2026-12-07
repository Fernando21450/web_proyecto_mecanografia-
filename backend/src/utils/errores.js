export class ApiError extends Error {
  constructor(estado, codigo, mensaje, detalles = null) {
    super(mensaje)
    this.name = 'ApiError'
    this.estado = estado
    this.codigo = codigo
    // `super(mensaje)` lo guarda como `message`, y `message` además no es
    // enumerable: al extender en JSON el mensaje desaparecía y el cliente se
    // quedaba solo con el código. Lo guardamos también con el nombre que usa
    // el resto del código.
    this.mensaje = mensaje
    this.detalles = detalles
  }

  /** 400. La petición está mal formada o no pasa la validación. */
  static validacion(mensaje = 'Los datos enviados no son válidos.', detalles = null) {
    return new ApiError(400, 'VALIDACION', mensaje, detalles)
  }

  /** 401. Falta el token o no es válido. */
  static noAutorizado(mensaje = 'Necesitas iniciar sesión para hacer esto.') {
    return new ApiError(401, 'NO_AUTORIZADO', mensaje)
  }

  /** 403. Hay token, pero no permiso para este recurso. */
  static prohibido(mensaje = 'No tienes permiso para este recurso.') {
    return new ApiError(403, 'PROHIBIDO', mensaje)
  }

  /** 404. El recurso no existe. */
  static noEncontrado(mensaje = 'No se ha encontrado lo que buscas.') {
    return new ApiError(404, 'NO_ENCONTRADO', mensaje)
  }

  /** 409. Choca con el estado actual: email duplicado, etc. */
  static conflicto(mensaje = 'Ese recurso ya existe.') {
    return new ApiError(409, 'CONFLICTO', mensaje)
  }

  /** 429. Se ha superado el límite de peticiones. */
  static demasiadasPeticiones(mensaje = 'Demasiados intentos. Espera un momento.') {
    return new ApiError(429, 'DEMASIADAS_PETICIONES', mensaje)
  }

  /** 500. Fallo nuestro. El mensaje nunca se envía al cliente. */
  static interno(mensaje = 'Error interno del servidor.') {
    return new ApiError(500, 'INTERNO', mensaje)
  }
}
