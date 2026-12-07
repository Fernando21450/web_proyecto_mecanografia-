export const DEFINICIONES = [
  { codigo: 'primer_test', condicion: (e) => e.totalTests >= 1 },
  { codigo: 'tests_10', condicion: (e) => e.totalTests >= 10 },
  { codigo: 'tests_50', condicion: (e) => e.totalTests >= 50 },
  { codigo: 'tests_100', condicion: (e) => e.totalTests >= 100 },
  { codigo: 'wpm_40', condicion: (e) => e.mejorWpm >= 40 },
  { codigo: 'wpm_60', condicion: (e) => e.mejorWpm >= 60 },
  { codigo: 'wpm_80', condicion: (e) => e.mejorWpm >= 80 },
  { codigo: 'wpm_100', condicion: (e) => e.mejorWpm >= 100 },
  { codigo: 'precision_100', condicion: (e) => e.testsPerfectos >= 1 },
  { codigo: 'consistencia_90', condicion: (e) => e.mejorConsistencia >= 90 },
  { codigo: 'sin_errores', condicion: (e) => e.testsSinErrores >= 1 },
  { codigo: 'racha_3', condicion: (e) => e.rachaMejor >= 3 },
  { codigo: 'racha_7', condicion: (e) => e.rachaMejor >= 7 },
  { codigo: 'racha_30', condicion: (e) => e.rachaMejor >= 30 },
  { codigo: 'ambos_modos', condicion: (e) => e.modos >= 2 },
  { codigo: 'caracteres_10000', condicion: (e) => e.caracteresTotales >= 10000 },
]

export function evaluarLogros(estadisticas) {
  return DEFINICIONES.filter(({ condicion }) => condicion(estadisticas)).map(
    ({ codigo }) => codigo,
  )
}
