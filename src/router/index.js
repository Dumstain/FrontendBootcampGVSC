import { createRouter, createWebHistory } from 'vue-router'
import HubRetos from '../views/HubRetos.vue'
import FlujoZen from '../views/FlujoZen.vue'
import CoEvaluacion from '../views/CoEvaluacion.vue'
import CalibracionFlujo from '../views/CalibracionFlujo.vue'
import GrafoConvergencia from '../views/GrafoConvergencia.vue'
import AdminView from '../views/AdminView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'hub',
      component: HubRetos
    },
    {
      path: '/flujo',
      name: 'flujo',
      component: FlujoZen
    },
    {
      path: '/evaluacion',
      name: 'evaluacion',
      component: CoEvaluacion
    },
    {
      path: '/calibracion',
      name: 'calibracion',
      component: CalibracionFlujo
    },
    {
      path: '/grafo',
      name: 'grafo',
      component: GrafoConvergencia
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminView
    }
  ]
})

export default router
