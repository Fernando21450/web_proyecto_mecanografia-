import { createRouter, createWebHistory } from 'vue-router'

import AppLayout from '@/components/layout/AppLayout.vue'
import HomeView from '@/views/HomeView.vue'
import TestView from '@/views/TestView.vue'
import LeccionesView from '@/views/LeccionesView.vue'
import LeccionView from '@/views/LeccionView.vue'
import ProgramadoresView from '@/views/ProgramadoresView.vue'
import ProgramadorView from '@/views/ProgramadorView.vue'
import EstadisticasView from '@/views/EstadisticasView.vue'
import PerfilView from '@/views/PerfilView.vue'
import RankingView from '@/views/RankingView.vue'
import TecladoView from '@/views/TecladoView.vue'
import AdminResumenView from '@/views/AdminResumenView.vue'
import AdminUsuariosView from '@/views/AdminUsuariosView.vue'
import AdminCrearUsuarioView from '@/views/AdminCrearUsuarioView.vue'
import AdminUsuarioView from '@/views/AdminUsuarioView.vue'
import AdminContenidoView from '@/views/AdminContenidoView.vue'
import AdminInformesView from '@/views/AdminInformesView.vue'
import AdminLeccionView from '@/views/AdminLeccionView.vue'
import AdminFragmentoView from '@/views/AdminFragmentoView.vue'
import SinPermisoView from '@/views/SinPermisoView.vue'
import LoginView from '@/views/LoginView.vue'
import RegistroView from '@/views/RegistroView.vue'
import NoEncontradoView from '@/views/NoEncontradoView.vue'
import { useAuthStore } from '@/stores/auth'

/**
 * Todas las páginas cuelgan de AppLayout, que envuelve cabecera y pie.
 * La ruta comodín va también dentro del layout para que la 404 conserve
 * la navegación y el usuario no se quede en una página sin salida.
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      component: AppLayout,
      children: [
        { path: '', name: 'inicio', component: HomeView },
        { path: 'test', name: 'test', component: TestView },
        {
          path: 'lecciones',
          name: 'lecciones',
          component: LeccionesView,
          // El invitado solo puede probar un test y ver el ranking.
          meta: { requiereAuth: true },
        },
        {
          path: 'lecciones/:id',
          name: 'leccion',
          component: LeccionView,
          meta: { requiereAuth: true },
        },
        {
          path: 'programadores',
          name: 'programadores',
          component: ProgramadoresView,
          meta: { requiereAuth: true },
        },
        {
          path: 'programadores/:id',
          name: 'programador',
          component: ProgramadorView,
          meta: { requiereAuth: true },
        },
        { path: 'ranking', name: 'ranking', component: RankingView },
        {
          path: 'estadisticas',
          name: 'estadisticas',
          component: EstadisticasView,
          // Las estadísticas son personales: sin sesión no hay nada que enseñar.
          meta: { requiereAuth: true },
        },
        {
          path: 'teclado',
          name: 'teclado',
          component: TecladoView,
          // El análisis se construye con los tests y lecciones del usuario.
          meta: { requiereAuth: true },
        },
        {
          path: 'perfil',
          name: 'perfil',
          component: PerfilView,
          // Rachas y logros también son personales.
          meta: { requiereAuth: true },
        },
        {
          path: 'admin',
          name: 'admin',
          component: AdminResumenView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/informes',
          name: 'admin-informes',
          component: AdminInformesView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/usuarios',
          name: 'admin-usuarios',
          component: AdminUsuariosView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/usuarios/nuevo',
          name: 'admin-usuario-nuevo',
          component: AdminCrearUsuarioView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/usuarios/:id',
          name: 'admin-usuario',
          component: AdminUsuarioView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/contenido',
          name: 'admin-contenido',
          component: AdminContenidoView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/contenido/lecciones/:id?',
          name: 'admin-contenido-leccion',
          component: AdminLeccionView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'admin/contenido/fragmentos/:id?',
          name: 'admin-contenido-fragmento',
          component: AdminFragmentoView,
          meta: { requiereAuth: true, requiereAdmin: true },
        },
        {
          path: 'sin-permiso',
          name: 'sin-permiso',
          component: SinPermisoView,
        },
        {
          path: 'login',
          name: 'login',
          component: LoginView,
          meta: { soloInvitados: true },
        },
        {
          path: 'registro',
          name: 'registro',
          component: RegistroView,
          meta: { soloInvitados: true },
        },
        { path: ':pathMatch(.*)*', name: 'no-encontrado', component: NoEncontradoView },
      ],
    },
  ],

  // Cada navegación empieza arriba del todo.
  scrollBehavior: () => ({ top: 0 }),
})

/**
 * Guard de sesión.
 *
 * Antes de decidir, espera a `inicializar()`: al recargar la página el access
 * token en memoria se ha perdido, y sin esa espera expulsaríamos a /login a
 * alguien que tiene una sesión perfectamente válida en su cookie.
 */
router.beforeEach(async (to) => {
  const auth = useAuthStore()

  await auth.inicializar()

  if (to.meta.requiereAuth && !auth.autenticado) {
    return { name: 'login', query: { destino: to.fullPath } }
  }

  if (to.meta.requiereAdmin && !auth.esAdmin) {
    return { name: 'sin-permiso' }
  }

  if (to.meta.soloInvitados && auth.autenticado) {
    return { name: 'inicio' }
  }

  return true
})

export default router
