<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { marked } from 'marked';
import GlassContainer from '../components/GlassContainer.vue';
import { supabase } from '../lib/supabaseClient';
import { useAppStore } from '../stores/appStore';

const store = useAppStore();

const allChallenges = ref([]);
const currentChallenge = ref(null);
const loadingChallenge = ref(true);

const parsedMarkdown = computed(() => {
  if (!currentChallenge.value) return 'No hay retos disponibles. Contacta a un administrador.';
  
  const content = `
# ${currentChallenge.value.title}

${currentChallenge.value.description}

## Definition of Done (Requisitos)
${currentChallenge.value.requirements?.map(r => `- ${r}`).join('\n') || '- Completar los objetivos listados.'}
  `;
  return marked(content);
});

const repoUrl = ref('');
const liveUrl = ref('');

const status = computed(() => store.state.profile?.user_state || 'pending');

const formatDate = (isoString) => {
  if (!isoString) return 'Sin fecha límite';
  return new Date(isoString).toLocaleDateString('es-ES', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
  });
};

const loadChallengeState = async () => {
  if (!currentChallenge.value) return;
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .eq('user_id', user.id)
    .eq('challenge_id', currentChallenge.value.id)
    .maybeSingle();

  if (!error && data) {
    repoUrl.value = data.repo_url;
    liveUrl.value = data.live_url;
  } else {
    repoUrl.value = '';
    liveUrl.value = '';
  }
};

const selectChallenge = (challengeId) => {
  const found = allChallenges.value.find(c => c.id === challengeId);
  if (found) {
    currentChallenge.value = found;
    loadChallengeState();
  }
};

onMounted(async () => {
  loadingChallenge.value = true;
  // 1. Fetch all challenges
  const { data: challenges, error: chError } = await supabase
    .from('challenges')
    .select('*')
    .order('created_at', { ascending: false });

  if (!chError && challenges && challenges.length > 0) {
    allChallenges.value = challenges;
    currentChallenge.value = challenges[0];
  } else {
    // Si la cache falla o no hay, usamos este placeholder temporalmente
    allChallenges.value = [{
      id: 'placeholder',
      title: 'Reto de Bienvenida',
      description: 'El administrador aún no ha configurado los retos o hubo un error de conexión.',
      requirements: ['Esperar a que se configuren los retos'],
      difficulty: 'Principiante',
      points: 0,
      due_date: null
    }];
    currentChallenge.value = allChallenges.value[0];
  }
  
  await loadChallengeState();
  loadingChallenge.value = false;
});

const submitChallenge = async () => {
  if (!repoUrl.value || !liveUrl.value || !currentChallenge.value) return;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  store.updateProfileState('submitted');

  const { error } = await supabase
    .from('submissions')
    .upsert({
      user_id: user.id,
      challenge_id: currentChallenge.value.id,
      repo_url: repoUrl.value,
      live_url: liveUrl.value
    }, { onConflict: 'user_id,challenge_id' });

  if (error) {
    store.updateProfileState('pending');
    store.notify('Error al enviar entregable', 'error');
  } else {
    store.notify('Reto entregado con éxito');
  }
};

// Resource vault
const resources = computed(() => {
  if (!currentChallenge.value) return [];
  return store.state.resources.filter(r => r.challenge_id === currentChallenge.value.id);
});
const newResourceUrl = ref('');

const getFavicon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
const extractDomain = (url) => { try { return new URL(url).hostname; } catch { return ''; } };

const addResource = () => {
  const url = newResourceUrl.value.trim();
  if (!url || !currentChallenge.value) return;
  const domain = extractDomain(url);
  if (!domain) return;
  
  store.addResource(url, domain, domain, currentChallenge.value.id);
  newResourceUrl.value = '';
};

const deleteResource = (id) => {
  store.removeResource(id);
};
</script>

<template>
  <div class="hub-container">
    <header class="page-header">
      <div class="header-left">
        <h1>Panel de Requisitos</h1>
        <p class="subtitle">Visualización de requisitos y recursos del reto activo.</p>
      </div>
      
      <div class="header-right">
        <!-- Selector de Retos -->
        <div class="challenge-selector" v-if="allChallenges.length > 0">
          <label>Reto Seleccionado:</label>
          <select :value="currentChallenge?.id" @change="e => selectChallenge(e.target.value)" class="glass-select">
            <option v-for="c in allChallenges" :key="c.id" :value="c.id">
              {{ c.title }}
            </option>
          </select>
        </div>

        <span class="status-badge" :class="status">
          <span class="pulse-dot" v-if="status !== 'submitted'"></span>
          <svg v-if="status === 'submitted'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {{ status === 'submitted' ? 'Reto Completado' : 'Reto en Curso' }}
        </span>
      </div>
    </header>

    <div v-if="loadingChallenge" class="loading-state">
      <div class="loader"></div>
      <p>Cargando requisitos...</p>
    </div>

    <div v-else class="content-grid">
      <div class="main-column">
        <GlassContainer class="mission-meta">
          <div class="meta-item">
            <span class="meta-label">Dificultad</span>
            <span class="meta-value badge" :class="currentChallenge?.difficulty?.toLowerCase()">{{ currentChallenge?.difficulty || 'Intermedio' }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Recompensa</span>
            <span class="meta-value badge points">{{ currentChallenge?.points || 100 }} XP</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Cierre</span>
            <span class="meta-value date">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {{ formatDate(currentChallenge?.due_date) }}
            </span>
          </div>
        </GlassContainer>

        <GlassContainer class="markdown-viewer">
          <div v-html="parsedMarkdown" class="markdown-body"></div>
        </GlassContainer>
      </div>

      <div class="side-panel">
        <GlassContainer class="delivery-box">
          <div class="panel-header">
            <div class="icon-wrap">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <h3>Panel de Entrega</h3>
          </div>
          
          <div class="form-group">
            <input type="text" v-model="repoUrl" placeholder="URL del Repositorio (GitHub)" class="floating-input" :disabled="status === 'submitted'" />
          </div>
          <div class="form-group">
            <input type="text" v-model="liveUrl" placeholder="URL del Despliegue (Vercel/Netlify)" class="floating-input" :disabled="status === 'submitted'" />
          </div>
          <button class="btn-submit" @click="submitChallenge" :disabled="status === 'submitted' || !repoUrl || !liveUrl">
            {{ status === 'submitted' ? '✓ Entregado' : 'Enviar Entregable' }}
          </button>
        </GlassContainer>

        <GlassContainer class="resource-vault">
          <div class="panel-header">
            <div class="icon-wrap info">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
            </div>
            <h3>Documentación de Referencia</h3>
          </div>
          
          <ul class="resource-list" v-if="resources.length > 0">
            <li v-for="res in resources" :key="res.id" class="resource-card">
              <img :src="getFavicon(res.domain)" :alt="res.domain" class="favicon" />
              <a :href="res.url" target="_blank" rel="noopener">{{ res.title }}</a>
              <button class="btn-delete-icon" @click="deleteResource(res.id)" title="Eliminar recurso">×</button>
            </li>
          </ul>
          <div v-else class="empty-resources">
            No hay referencias guardadas para este reto.
          </div>
          <div class="add-resource">
            <input v-model="newResourceUrl" @keydown.enter="addResource" placeholder="Pegar URL de recurso..." class="floating-input" />
            <button @click="addResource" class="btn-add">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
          </div>
        </GlassContainer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hub-container {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-section);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left h1 {
  font-size: 2.5rem;
  font-weight: 500;
  margin-bottom: 0.25rem;
  color: var(--on-surface);
}

.header-left .subtitle {
  color: var(--on-surface-variant);
  font-size: 1.1rem;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.challenge-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.challenge-selector label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--on-surface-variant);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.glass-select {
  padding: 0.6rem 2.5rem 0.6rem 1rem;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: 0.95rem;
  color: var(--on-surface);
  font-weight: 500;
  outline: none;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 0.7rem center;
  background-size: 1em;
  transition: var(--transition);
  max-width: 250px;
}

.glass-select:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(148, 163, 184, 0.2);
}

.status-badge {
  padding: 0.6rem 1.25rem;
  border-radius: var(--radius-full);
  font-size: 0.95rem;
  font-weight: 600;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  box-shadow: var(--glass-shadow);
  color: var(--on-surface-variant);
}

.status-badge.submitted {
  background: rgba(16, 185, 129, 0.15);
  color: var(--primary);
  border-color: rgba(16, 185, 129, 0.3);
}

.pulse-dot {
  width: 8px;
  height: 8px;
  background-color: var(--primary);
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(148, 163, 184, 0.7); }
  70% { box-shadow: 0 0 0 10px rgba(148, 163, 184, 0); }
  100% { box-shadow: 0 0 0 0 rgba(148, 163, 184, 0); }
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 5rem 0;
  color: var(--on-surface-variant);
  gap: 1.5rem;
}

.loader {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(148, 163, 184, 0.2);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.content-grid {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: var(--spacing-section);
  align-items: start;
}

.main-column {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.mission-meta {
  display: flex;
  gap: calc(var(--spacing-section) / 2);
  padding: 1.5rem 2rem;
  background: rgba(255, 255, 255, 0.8);
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.meta-label {
  font-size: 0.8rem;
  text-transform: uppercase;
  color: var(--outline);
  letter-spacing: 0.5px;
  font-weight: 600;
}

.badge {
  font-size: 0.85rem;
  padding: 0.3rem 0.8rem;
  border-radius: var(--radius-full);
  font-weight: 600;
  display: inline-block;
  width: fit-content;
}

.badge.points { background: rgba(16, 185, 129, 0.15); color: var(--primary); }
.badge.principiante { background: rgba(186, 230, 253, 0.3); color: var(--surface-tint); }
.badge.intermedio { background: rgba(148, 163, 184, 0.2); color: var(--primary); }
.badge.avanzado { background: rgba(248, 113, 113, 0.15); color: var(--error); }

.date {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--on-surface);
  font-weight: 500;
}

.markdown-viewer {
  padding: 3rem;
  min-height: 400px;
  background: rgba(255, 255, 255, 0.8);
}

.markdown-body {
  line-height: 1.8;
  color: var(--on-surface-variant);
  font-size: 1.05rem;
}
.markdown-body :deep(h1), .markdown-body :deep(h2), .markdown-body :deep(h3) {
  color: var(--on-surface);
  margin-bottom: 1rem;
  margin-top: 2rem;
  font-weight: 500;
}
.markdown-body :deep(h1) { font-size: 2rem; margin-top: 0; }
.markdown-body :deep(h2) { font-size: 1.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid rgba(0,0,0,0.1); }
.markdown-body :deep(ul) { padding-left: 1.5rem; margin-bottom: 1.5rem; }
.markdown-body :deep(li) { margin-bottom: 0.5rem; }
.markdown-body :deep(code) {
  background: rgba(0,0,0,0.05);
  padding: 0.2rem 0.4rem;
  border-radius: 6px;
  font-size: 0.9em;
  color: var(--primary);
}
.markdown-body :deep(strong) { font-weight: 600; color: var(--on-surface); }

.side-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  position: sticky;
  top: 2rem;
}

.delivery-box, .resource-vault {
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.8);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  background: linear-gradient(135deg, var(--primary), var(--surface-container-high));
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(148, 163, 184, 0.3);
}

.icon-wrap.info {
  background: linear-gradient(135deg, var(--surface-container), var(--surface-tint));
  box-shadow: 0 4px 10px rgba(186, 230, 253, 0.5);
}

.panel-header h3 {
  font-weight: 500;
  font-size: 1.1rem;
  color: var(--on-surface);
}

.form-group {
  margin-bottom: 1rem;
}

.floating-input {
  width: 100%;
  padding: 0.85rem 1rem;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: 0.95rem;
  outline: none;
  transition: var(--transition);
  color: var(--on-surface);
}
.floating-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(148, 163, 184, 0.2);
}
.floating-input::placeholder { color: var(--outline); }

.btn-submit {
  width: 100%;
  padding: 0.85rem;
  background: linear-gradient(135deg, var(--on-surface), var(--on-surface-variant));
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 1rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
  margin-top: 0.5rem;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}
.btn-submit:hover:not(:disabled) { 
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.15);
}
.btn-submit:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none; }

.resource-list {
  list-style: none;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.resource-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  transition: var(--transition);
  position: relative;
}
.resource-card:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: translateX(4px);
  border-color: var(--surface-container);
}

.favicon {
  width: 20px;
  height: 20px;
  border-radius: 4px;
}

.resource-card a {
  color: var(--on-surface-variant);
  text-decoration: none;
  font-size: 0.95rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}
.resource-card a:hover {
  color: var(--surface-tint);
}

.btn-delete-icon {
  background: none;
  border: none;
  color: var(--outline);
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  opacity: 0.5;
  transition: var(--transition);
}
.btn-delete-icon:hover {
  color: var(--error);
  opacity: 1;
}

.empty-resources {
  font-size: 0.85rem;
  color: var(--outline);
  font-style: italic;
  margin-bottom: 1.5rem;
  text-align: center;
  padding: 1rem;
  background: rgba(255,255,255,0.4);
  border-radius: var(--radius-sm);
}

.add-resource {
  display: flex;
  gap: 0.5rem;
}

.btn-add {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-sm);
  border: none;
  background: var(--surface-container);
  color: var(--on-surface);
  cursor: pointer;
  transition: var(--transition);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 10px rgba(186, 230, 253, 0.4);
}
.btn-add:hover { 
  background: var(--surface-tint);
  transform: translateY(-2px);
  color: white;
}

@media (max-width: 1024px) {
  .content-grid { grid-template-columns: 1fr; }
  .side-panel { position: static; }
  .header-right { flex-direction: column; align-items: flex-start; }
}

@media (max-width: 768px) {
  .page-header { flex-direction: column; align-items: flex-start; gap: 1rem; }
  .mission-meta { flex-direction: column; gap: 1rem; }
}
</style>
