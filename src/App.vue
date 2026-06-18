<script setup>
import { ref, onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { supabase } from './lib/supabaseClient'
import LoginView from './views/LoginView.vue'
import { useAppStore } from './stores/appStore'
import ToastNotification from './components/ToastNotification.vue'

const session = ref(null)
const store = useAppStore()

onMounted(async () => {
  const { data } = await supabase.auth.getSession()
  session.value = data.session
  if (session.value) {
    store.loadInitialData(session.value.user.id)
  }

  supabase.auth.onAuthStateChange((_event, _session) => {
    session.value = _session
    if (_session) {
      store.loadInitialData(_session.user.id)
    } else {
      store.clearData()
    }
  })
})

const handleLogout = async () => {
  await supabase.auth.signOut()
}
</script>

<template>
  <div class="app-layout">
    <template v-if="!session">
      <LoginView />
    </template>
    <template v-else>
      <nav class="sidebar">
        <div class="logo">
          <h2>Espiral</h2>
        </div>
        <div class="nav-links">
          <router-link to="/">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
            <span>Panel de Requisitos</span>
          </router-link>
          <router-link to="/flujo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-1.2 0-2.4.6-3 1.7A3.6 3.6 0 0 0 4.6 9c-1 .6-1.7 1.8-1.5 3.2.1 1.4 1.1 2.5 2.3 3A3.6 3.6 0 0 0 9 19.7c.6 1 1.8 1.6 3 1.6s2.4-.6 3-1.7A3.6 3.6 0 0 0 19.4 15c1-.6 1.7-1.8 1.5-3.2-.1-1.4-1.1-2.5-2.3-3A3.6 3.6 0 0 0 15 4.3c-.6-1-1.8-1.6-3-1.6Z"/><path d="m8 14.5 3-2.5 2 2 3-3.5"/></svg>
            <span>Espacio de Trabajo</span>
          </router-link>
          <router-link to="/evaluacion">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>Revisión de Pares</span>
          </router-link>
          <router-link to="/calibracion">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>
            <span>Métricas de Rendimiento</span>
          </router-link>
          <router-link to="/grafo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            <span>Mapa de Conocimiento</span>
          </router-link>
          
          <router-link to="/admin">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            <span>Admin</span>
          </router-link>
          
          <button class="btn-logout" @click="handleLogout">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Salir</span>
          </button>
        </div>
      </nav>
      <main class="content-area">
        <RouterView />
      </main>
    </template>
    <div class="background-mesh"></div>
    <ToastNotification />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  width: 100%;
}

.sidebar {
  width: 240px;
  min-width: 240px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-right: 1px solid rgba(255, 255, 255, 0.2);
  padding: 2rem 1.25rem;
  display: flex;
  flex-direction: column;
  z-index: 10;
}

.logo {
  margin-bottom: 3rem;
  padding-left: 0.75rem;
}

.logo h2 {
  font-weight: 300;
  letter-spacing: 3px;
  font-size: 1.4rem;
  color: var(--on-surface);
  text-transform: uppercase;
}

.nav-links {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  height: 100%;
}

.nav-links a, .btn-logout {
  text-decoration: none;
  color: var(--on-surface-variant);
  font-size: 0.95rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  transition: var(--transition);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-left: 3px solid transparent;
}

.nav-links a svg, .btn-logout svg {
  flex-shrink: 0;
  opacity: 0.6;
  transition: var(--transition);
}

.nav-links a:hover {
  background: rgba(255, 255, 255, 0.15);
  color: var(--on-surface);
}

.nav-links a:hover svg {
  opacity: 1;
}

.nav-links a.router-link-active {
  background: rgba(255, 255, 255, 0.2);
  color: var(--on-surface);
  border-left-color: var(--on-surface);
}

.nav-links a.router-link-active svg {
  opacity: 1;
}

.btn-logout {
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
  width: 100%;
  margin-top: auto; /* Push to bottom */
  font-family: inherit;
}

.btn-logout:hover {
  background: rgba(254, 202, 202, 0.2);
  color: var(--error);
}

.btn-logout:hover svg {
  opacity: 1;
  color: var(--error);
}

.content-area {
  flex: 1;
  padding: 2.5rem;
  z-index: 10;
  overflow-y: auto;
  max-height: 100vh;
}

.background-mesh {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  background-color: var(--background);
  background-image: 
    radial-gradient(at 40% 20%, hsla(204,100%,94%,1) 0px, transparent 50%),
    radial-gradient(at 80% 0%, hsla(214,32%,91%,1) 0px, transparent 50%),
    radial-gradient(at 0% 50%, hsla(204,100%,97%,1) 0px, transparent 50%),
    radial-gradient(at 80% 50%, hsla(213,27%,84%,1) 0px, transparent 50%),
    radial-gradient(at 0% 100%, hsla(200,80%,90%,1) 0px, transparent 50%),
    radial-gradient(at 80% 100%, hsla(210,40%,88%,1) 0px, transparent 50%),
    radial-gradient(at 0% 0%, hsla(215,25%,85%,1) 0px, transparent 50%);
  filter: blur(60px);
  opacity: 0.8;
  animation: mesh-breathe 20s ease-in-out infinite alternate;
  pointer-events: none;
}

@keyframes mesh-breathe {
  0% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.1) rotate(2deg); }
  100% { transform: scale(1) rotate(-2deg); }
}

@media (max-width: 1024px) {
  .sidebar {
    width: 100%;
    min-width: 100%;
    flex-direction: row;
    padding: 1rem 1.5rem;
    align-items: center;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  }
  .logo { margin-bottom: 0; margin-right: 2rem; }
  .nav-links {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0.25rem;
    width: auto;
  }
  .nav-links a, .btn-logout {
    border-left: none;
    border-bottom: 2px solid transparent;
    padding: 0.5rem 0.6rem;
    font-size: 0.85rem;
  }
  .nav-links a.router-link-active {
    border-left-color: transparent;
    border-bottom-color: var(--on-surface);
  }
  .nav-links a span, .btn-logout span { display: none; }
  .btn-logout { margin-top: 0; width: auto; }
  .content-area { max-height: calc(100vh - 60px); padding: 1.5rem; }
}

@media (max-width: 768px) {
  .content-area { padding: 1rem; }
}
</style>
