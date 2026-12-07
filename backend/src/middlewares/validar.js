export function validar(esquema) {
  return (req, _res, next) => {
    try {
      req.body = esquema.parse(req.body)
      next()
    } catch (error) {
      next(error)
    }
  }
}

export function validarConsulta(esquema) {
  return (req, _res, next) => {
    try {
      req.consulta = esquema.parse(req.query)
      next()
    } catch (error) {
      next(error)
    }
  }
}


export function validarParametros(esquema) {
  return (req, _res, next) => {
    try {
      req.parametros = esquema.parse(req.params)
      next()
    } catch (error) {
      next(error)
    }
  }
}
