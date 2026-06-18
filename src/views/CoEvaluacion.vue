<script setup>
import { ref, onMounted } from 'vue';
import GlassContainer from '../components/GlassContainer.vue';
import { supabase } from '../lib/supabaseClient';
import { useAppStore } from '../stores/appStore';

const store = useAppStore();

const reviewData = ref({
  legibility: 3,
  legibilityComment: '',
  efficiency: 3,
  efficiencyComment: '',
  ux: 3,
  uxComment: ''
});

const peers = ref([]);
const selectedPeer = ref(null);
const submitted = ref(false);

onMounted(async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from('submissions')
    .select('user_id, repo_url, live_url, users (email)')
    .neq('user_id', user.id);

  if (!error && data) {
    peers.value = data.map(sub => ({
      id: sub.user_id,
      email: sub.users?.email || 'Colega',
      repoUrl: sub.repo_url,
      liveUrl: sub.live_url
    }));
    if (peers.value.length > 0) {
      selectedPeer.value = peers.value[0];
    }
  }
});

const submitReview = async () => {
  if (!selectedPeer.value) return;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  submitted.value = true;
  
  const { error } = await supabase
    .from('peer_reviews')
    .insert({
      reviewer_id: user.id,
      challenge_id: 'ch1',
      legibility: reviewData.value.legibility,
      legibility_comment: reviewData.value.legibilityComment,
      efficiency: reviewData.value.efficiency,
      efficiency_comment: reviewData.value.efficiencyComment,
      ux_ui: reviewData.value.ux,
      ux_ui_comment: reviewData.value.uxComment
    });

  if (error) {
    submitted.value = false;
    store.notify('Error al enviar la evaluación', 'error');
  } else {
    store.notify('Evaluación enviada con éxito');
  }
};
</script>

<template>
  <div class="coevaluacion-container">
    <header class="page-header">
      <h1>Revisión de Pares</h1>
    </header>

    <div class="split-screen">
      <div class="peer-work">
        <GlassContainer class="peer-info">
          <h2>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            Revisión de Compañeros
          </h2>
          
          <div class="peer-selector" v-if="peers.length > 0">
            <label for="peer-select" class="selector-label">Seleccionar compañero a evaluar:</label>
            <select id="peer-select" v-model="selectedPeer" class="floating-select">
              <option v-for="peer in peers" :key="peer.id" :value="peer">{{ peer.email }}</option>
            </select>
          </div>

          <div v-if="selectedPeer">
            <p class="author">Autor: {{ selectedPeer.email }}</p>
            <div class="links">
              <a :href="selectedPeer.repoUrl" target="_blank" class="btn-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/></svg>
                Repositorio
              </a>
              <a :href="selectedPeer.liveUrl" target="_blank" class="btn-link primary">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                Despliegue
              </a>
            </div>
            
            <div class="evaluation-instructions">
              <h4>Instrucciones:</h4>
              <p>Revisa el código en el repositorio y la funcionalidad en el despliegue. Usa la rúbrica de la derecha para calificar honestamente el trabajo de tu compañero. Tu retroalimentación lo ayudará a mejorar.</p>
            </div>
          </div>
          <div v-else class="no-peers">
            <p>No hay entregas disponibles de compañeros para co-evaluar en este momento.</p>
          </div>
        </GlassContainer>
      </div>

      <div class="review-form">
        <GlassContainer class="form-container">
          <h2>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            Rúbrica de Revisión
          </h2>

          <div class="criteria-group">
            <label>Legibilidad <span class="score">({{ reviewData.legibility }}/5)</span></label>
            <input type="range" min="1" max="5" v-model="reviewData.legibility" class="slider" />
            <textarea v-model="reviewData.legibilityComment" class="criteria-comment" placeholder="Comentario sobre legibilidad..."></textarea>
          </div>

          <div class="criteria-group">
            <label>Eficiencia <span class="score">({{ reviewData.efficiency }}/5)</span></label>
            <input type="range" min="1" max="5" v-model="reviewData.efficiency" class="slider" />
            <textarea v-model="reviewData.efficiencyComment" class="criteria-comment" placeholder="Comentario sobre eficiencia..."></textarea>
          </div>

          <div class="criteria-group">
            <label>UX / UI <span class="score">({{ reviewData.ux }}/5)</span></label>
            <input type="range" min="1" max="5" v-model="reviewData.ux" class="slider" />
            <textarea v-model="reviewData.uxComment" class="criteria-comment" placeholder="Comentario sobre UX/UI..."></textarea>
          </div>

          <button class="btn-submit" @click="submitReview" :disabled="submitted || !selectedPeer">
            {{ submitted ? '✓ Evaluación Enviada' : 'Enviar Evaluación' }}
          </button>
        </GlassContainer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.coevaluacion-container {
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-section) / 2);
}

.page-header h1 {
  font-size: 2.2rem;
  font-weight: 300;
}

.split-screen {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(var(--spacing-section) / 2);
}

.peer-info, .calendar-widget, .form-container {
  padding: 1.5rem;
}

.peer-work {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

h2, h3 {
  font-weight: 400;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.05rem;
}

.selector-label {
  font-size: 0.85rem;
  color: var(--on-surface-variant);
}

.floating-select {
  width: 100%;
  padding: 0.65rem 0.85rem;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: 0.95rem;
  outline: none;
  color: var(--on-surface);
  cursor: pointer;
  margin-top: 0.4rem;
  margin-bottom: 1.25rem;
  transition: var(--transition);
}
.floating-select:focus {
  background: rgba(255, 255, 255, 0.7);
  box-shadow: 0 0 0 2px rgba(167, 243, 208, 0.4);
}

.author {
  color: var(--on-surface-variant);
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.links {
  display: flex;
  gap: 0.75rem;
}

.btn-link {
  padding: 0.6rem 1.2rem;
  border-radius: var(--radius-sm);
  text-decoration: none;
  font-size: 0.9rem;
  border: 1px solid var(--on-surface);
  color: var(--on-surface);
  transition: var(--transition);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.btn-link.primary {
  background: var(--on-surface);
  color: white;
}
.btn-link:hover { opacity: 0.8; }

.no-peers {
  padding: 2rem 1rem;
  text-align: center;
  color: var(--outline);
  font-size: 0.95rem;
  border: 1px dashed var(--glass-border);
  border-radius: var(--radius-md);
}

.evaluation-instructions {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--glass-border);
}

.evaluation-instructions h4 {
  font-size: 0.95rem;
  color: var(--on-surface);
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.evaluation-instructions p {
  font-size: 0.9rem;
  color: var(--on-surface-variant);
  line-height: 1.6;
}

.criteria-group {
  margin-bottom: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.criteria-group label {
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.score {
  font-size: 0.8rem;
  color: var(--outline);
}

.slider {
  width: 100%;
  accent-color: var(--on-surface);
}

.criteria-comment {
  width: 100%;
  min-height: 50px;
  padding: 0.5rem 0.7rem;
  background: rgba(255, 255, 255, 0.3);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  resize: none;
  font-family: inherit;
  font-size: 0.85rem;
  outline: none;
  color: var(--on-surface);
  transition: var(--transition);
}
.criteria-comment:focus {
  background: rgba(255,255,255,0.5);
  box-shadow: 0 0 0 2px rgba(167,243,208,0.3);
}
.criteria-comment::placeholder { color: var(--outline); }

.btn-submit {
  width: 100%;
  padding: 0.7rem;
  background: var(--on-surface);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
  margin-top: 0.5rem;
}
.btn-submit:hover:not(:disabled) { background: #2d3748; }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }

@media (max-width: 1024px) {
  .split-screen { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .page-header h1 { font-size: 1.8rem; }
  .links { flex-direction: column; }
}
</style>
