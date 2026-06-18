<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabaseClient'
import GlassContainer from '../components/GlassContainer.vue'

const email = ref('')
const password = ref('')
const isSignUp = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const handleAuth = async () => {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    if (isSignUp.value) {
      const { data, error } = await supabase.auth.signUp({
        email: email.value,
        password: password.value,
      })
      if (error) throw error
      successMessage.value = '¡Registro exitoso! Por favor, inicia sesión.'
      isSignUp.value = false
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.value,
        password: password.value,
      })
      if (error) throw error
    }
  } catch (err) {
    errorMessage.value = err.message || 'Ocurrió un error inesperado.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-wrapper">
    <div class="ambient-light"></div>
    <div class="ambient-light light-2"></div>
    
    <GlassContainer class="login-card">
      <div class="login-header">
        <div class="logo-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="url(#gradient)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="var(--primary)" />
                <stop offset="100%" stop-color="var(--surface-container)" />
              </linearGradient>
            </defs>
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
        </div>
        <h1>Espiral</h1>
        <p>{{ isSignUp ? 'Inicia tu viaje en el bootcamp' : 'Torre de Control de Aprendizaje' }}</p>
      </div>

      <form @submit.prevent="handleAuth" class="login-form">
        <div class="form-group">
          <label for="email">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            Email
          </label>
          <input id="email" type="email" v-model="email" required placeholder="tu@email.com" class="floating-input" />
        </div>

        <div class="form-group">
          <label for="password">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            Contraseña
          </label>
          <input id="password" type="password" v-model="password" required placeholder="••••••••" class="floating-input" />
        </div>

        <button type="submit" :disabled="loading" class="btn-auth">
          <span v-if="loading" class="loader"></span>
          <span v-else>{{ isSignUp ? 'Registrarse' : 'Iniciar Sesión' }}</span>
          <svg v-if="!loading" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </form>

      <div v-if="errorMessage" class="alert error">
        {{ errorMessage }}
      </div>
      <div v-if="successMessage" class="alert success">
        {{ successMessage }}
      </div>

      <div class="login-footer">
        <button type="button" @click="isSignUp = !isSignUp" class="btn-toggle">
          {{ isSignUp ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate' }}
        </button>
      </div>
    </GlassContainer>
  </div>
</template>

<style scoped>
.login-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  width: 100%;
  padding: 1rem;
  position: relative;
  overflow: hidden;
  background-color: var(--bg-color);
}

.ambient-light {
  position: absolute;
  width: 600px;
  height: 600px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, rgba(0,0,0,0) 70%);
  top: -100px;
  left: -100px;
  pointer-events: none;
  z-index: 0;
}

.ambient-light.light-2 {
  background: radial-gradient(circle, rgba(129, 140, 248, 0.1) 0%, rgba(0,0,0,0) 70%);
  bottom: -200px;
  right: -100px;
  top: auto;
  left: auto;
}

.login-card {
  width: 100%;
  max-width: 420px;
  padding: 3rem 2.5rem;
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-section) / 2);
  position: relative;
  z-index: 1;
  background: rgba(30, 41, 59, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}

.login-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo-icon {
  margin-bottom: 1rem;
  filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.4));
}

.login-header h1 {
  font-size: 2.5rem;
  font-weight: 300;
  letter-spacing: 6px;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
  background: linear-gradient(to right, var(--on-surface), var(--on-surface-variant));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.login-header p {
  color: var(--outline);
  font-size: 0.95rem;
  letter-spacing: 1px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 0.85rem;
  color: var(--on-surface-variant);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.form-group label svg {
  opacity: 0.7;
}

.floating-input {
  width: 100%;
  padding: 0.85rem 1rem;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: 1rem;
  outline: none;
  transition: var(--transition);
  color: var(--on-surface);
}

.floating-input::placeholder {
  color: var(--outline);
}

.floating-input:focus {
  background: rgba(15, 23, 42, 0.9);
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15);
}

.btn-auth {
  width: 100%;
  padding: 0.9rem;
  background: linear-gradient(135deg, var(--primary), var(--surface-tint));
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: 1rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
  margin-top: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  box-shadow: 0 4px 15px rgba(2, 132, 199, 0.3);
}

.btn-auth:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(2, 132, 199, 0.4);
  background: linear-gradient(135deg, var(--primary), var(--surface-container));
}

.btn-auth:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
}

.loader {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.alert {
  padding: 0.8rem 1rem;
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  text-align: center;
  line-height: 1.5;
  backdrop-filter: blur(8px);
}

.alert.error {
  background: rgba(239, 68, 68, 0.1);
  color: var(--error);
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.alert.success {
  background: rgba(56, 189, 248, 0.1);
  color: var(--primary);
  border: 1px solid rgba(56, 189, 248, 0.2);
}

.login-footer {
  text-align: center;
  margin-top: 0.5rem;
}

.btn-toggle {
  background: none;
  border: none;
  color: var(--outline);
  font-size: 0.9rem;
  cursor: pointer;
  transition: var(--transition);
}

.btn-toggle:hover {
  color: var(--primary);
}
</style>
