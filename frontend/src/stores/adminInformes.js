import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Estado de los informes del panel.
 *
 * Cada sección guarda sus datos y su error por separado. Las peticiones llevan
 * un contador para que una respuesta lenta no pise a otra más reciente, igual
 * que en el resto del panel.
 */
export const SECCIONES = ['actividad', 'usuarios', 'contenido', 'auditoria']

function parametrosPeriodo(periodo) {
  if (periodo.tipo === 'personalizado') {
    return { periodo: 'personalizado', desde: periodo.desde, hasta: periodo.hasta }
  }

  return { periodo: periodo.tipo }
}

export const useAdminInformesStore = defineStore('adminInformes', () => {
  const periodo = ref({ tipo: '30d', desde: '', hasta: '' })
  const datos = ref({})
  const cargando = ref({})
  const errores = ref({})

  const peticiones = {
    actividad: 0,
    usuarios: 0,
    contenido: 0,
    auditoria: 0,
  }

  function cambiarPeriodo(nuevo) {
    periodo.value = { ...nuevo }
    datos.value = {}
  }

  /**
   * @param {string} seccion
   * @returns {Promise<void>}
   */
  async function cargarSeccion(seccion) {
    if (!SECCIONES.includes(seccion)) return

    const peticion = ++peticiones[seccion]
    cargando.value[seccion] = true
    errores.value[seccion] = ''

    try {
      const { data } = await api.get(`/admin/informes/${seccion}`, {
        params: parametrosPeriodo(periodo.value),
      })

      if (peticion !== peticiones[seccion]) return
      datos.value[seccion] = data.data
    } catch (fallo) {
      if (peticion === peticiones[seccion]) {
        errores.value[seccion] = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticiones[seccion]) {
        cargando.value[seccion] = false
      }
    }
  }

  return {
    periodo,
    datos,
    cargando,
    errores,
    cambiarPeriodo,
    cargarSeccion,
  }
})
