<script setup>
import { computed } from 'vue';
import { useAppStore } from '../stores/appStore';

const store = useAppStore();
const toast = computed(() => store.state.toast);

const closeToast = () => {
  store.clearToast();
};
</script>

<template>
  <Transition name="toast">
    <div v-if="toast.visible" class="toast-notification" :class="toast.type">
      <div class="toast-icon">
        <svg v-if="toast.type === 'success'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <svg v-else-if="toast.type === 'error'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      </div>
      <div class="toast-content">
        {{ toast.message }}
      </div>
      <button class="toast-close" @click="closeToast">×</button>
    </div>
  </Transition>
</template>

<style scoped>
.toast-notification {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 9999;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 10px 40px rgba(31, 38, 135, 0.15);
  border-radius: var(--radius-md);
  color: var(--on-surface);
  min-width: 280px;
}

.toast-notification.success {
  border-left: 4px solid var(--primary, #10b981);
}

.toast-notification.error {
  border-left: 4px solid var(--error, #f43f5e);
}

.toast-notification.info {
  border-left: 4px solid var(--surface-tint, #1e40af);
}

.toast-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.toast-notification.success .toast-icon { color: var(--primary, #10b981); }
.toast-notification.error .toast-icon { color: var(--error, #f43f5e); }
.toast-notification.info .toast-icon { color: var(--surface-tint, #1e40af); }

.toast-content {
  flex: 1;
  font-size: 0.95rem;
  font-weight: 500;
}

.toast-close {
  background: none;
  border: none;
  color: var(--outline);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  padding: 0 0 0 0.5rem;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.toast-close:hover {
  opacity: 1;
}

/* Animations */
.toast-enter-active,
.toast-leave-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(30px) scale(0.9);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(30px) scale(0.9);
}
</style>
