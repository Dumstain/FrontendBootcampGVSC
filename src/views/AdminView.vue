<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabaseClient'
import GlassContainer from '../components/GlassContainer.vue'
import { useAppStore } from '../stores/appStore'

const store = useAppStore()
const challenges = ref([])
const loading = ref(true)
const isSubmitting = ref(false)
const isEditing = ref(false)
const editingId = ref(null)

const form = ref({
  title: '',
  description: '',
  requirements: '',
  due_date: '',
  difficulty: 'Intermedio',
  points: 100
})

const fetchChallenges = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      if (error.message.includes('created_at')) {
        // Fallback for before migration is run
        const fallback = await supabase.from('challenges').select('*')
        if (fallback.error) throw fallback.error
        challenges.value = fallback.data
      } else {
        throw error
      }
    } else {
      challenges.value = data
    }
  } catch (err) {
    store.notify('Error al cargar los retos: ' + err.message, 'error')
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.value = { 
    title: '', 
    description: '', 
    requirements: '',
    due_date: '',
    difficulty: 'Intermedio',
    points: 100
  }
  isEditing.value = false
  editingId.value = null
}

const editChallenge = (challenge) => {
  // Format date for datetime-local input
  let formattedDate = ''
  if (challenge.due_date) {
    const date = new Date(challenge.due_date)
    formattedDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16)
  }

  form.value = {
    title: challenge.title,
    description: challenge.description,
    requirements: challenge.requirements?.join('\n') || '',
    due_date: formattedDate,
    difficulty: challenge.difficulty || 'Intermedio',
    points: challenge.points || 100
  }
  isEditing.value = true
  editingId.value = challenge.id
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const deleteChallenge = async (id) => {
  if (!confirm('¿Estás seguro de que quieres eliminar este reto?')) return
  
  try {
    const { error } = await supabase
      .from('challenges')
      .delete()
      .eq('id', id)
      
    if (error) throw error
    
    challenges.value = challenges.value.filter(c => c.id !== id)
    store.notify('Reto eliminado correctamente')
  } catch (err) {
    store.notify('Error al eliminar: ' + err.message, 'error')
  }
}

const submitChallenge = async () => {
  isSubmitting.value = true

  try {
    const requirementsArray = form.value.requirements
      .split('\n')
      .map(r => r.trim())
      .filter(r => r.length > 0)

    const payload = {
      title: form.value.title,
      description: form.value.description,
      requirements: requirementsArray,
      due_date: form.value.due_date ? new Date(form.value.due_date).toISOString() : null,
      difficulty: form.value.difficulty,
      points: parseInt(form.value.points) || 0
    }

    if (isEditing.value) {
      const { data, error } = await supabase
        .from('challenges')
        .update(payload)
        .eq('id', editingId.value)
        .select()
        .single()
        
      if (error) throw error
      
      const index = challenges.value.findIndex(c => c.id === editingId.value)
      if (index !== -1) challenges.value[index] = data
      
      store.notify('Reto actualizado correctamente')
    } else {
      // Generate a unique ID since the database doesn't auto-generate them for this table
      payload.id = 'ch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

      const { data, error } = await supabase
        .from('challenges')
        .insert(payload)
        .select()
        .single()
        
      if (error) throw error
      
      challenges.value.unshift(data)
      store.notify('Reto creado correctamente')
    }
    
    resetForm()
  } catch (err) {
    store.notify('Error al guardar: ' + err.message, 'error')
  } finally {
    isSubmitting.value = false
  }
}

const formatDate = (isoString) => {
  if (!isoString) return 'Sin fecha límite'
  return new Date(isoString).toLocaleDateString('es-ES', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

onMounted(() => {
  fetchChallenges()
})
</script>

<template>
  <div class="admin-view">
    <header class="view-header">
      <div class="header-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
      </div>
      <div>
        <h1>Gestión de Retos</h1>
        <p>Configura las misiones y parámetros de los estudiantes.</p>
      </div>
    </header>

    <div class="admin-grid">
      <!-- Formulario -->
      <GlassContainer class="form-panel">
        <h2 class="panel-title">
          {{ isEditing ? 'Editar Reto' : 'Crear Nuevo Reto' }}
        </h2>
        
        <form @submit.prevent="submitChallenge" class="challenge-form">
          <div class="form-group">
            <label>Título del Reto</label>
            <input type="text" v-model="form.title" required placeholder="Ej: Challenge 1: Vue Basics" />
          </div>
          
          <div class="form-row">
            <div class="form-group half">
              <label>Puntos (XP)</label>
              <input type="number" v-model="form.points" required min="0" step="10" />
            </div>
            
            <div class="form-group half">
              <label>Dificultad</label>
              <select v-model="form.difficulty" required>
                <option value="Principiante">Principiante</option>
                <option value="Intermedio">Intermedio</option>
                <option value="Avanzado">Avanzado</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Fecha Límite</label>
            <input type="datetime-local" v-model="form.due_date" />
          </div>
          
          <div class="form-group">
            <label>Descripción</label>
            <textarea v-model="form.description" required rows="3" placeholder="Describe el objetivo principal del reto..."></textarea>
          </div>
          
          <div class="form-group">
            <label>Requisitos / Definition of Done (Uno por línea)</label>
            <textarea v-model="form.requirements" required rows="5" placeholder="- Crear aplicación base con Vite\n- Implementar enrutador\n- Aplicar diseño responsivo"></textarea>
          </div>
          
          <div class="form-actions">
            <button type="button" v-if="isEditing" @click="resetForm" class="btn-cancel">Cancelar</button>
            <button type="submit" :disabled="isSubmitting" class="btn-primary">
              <span v-if="isSubmitting" class="loader-small"></span>
              <span v-else>{{ isEditing ? 'Actualizar Reto' : 'Crear Reto' }}</span>
            </button>
          </div>
        </form>
      </GlassContainer>

      <!-- Lista de Retos -->
      <div class="challenges-list">
        <div v-if="loading" class="loading-state">
          <div class="loader"></div>
          <p>Sincronizando retos...</p>
        </div>
        <div v-else-if="challenges.length === 0" class="empty-state">
          <GlassContainer>
            <div class="empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            </div>
            <p>El hub está vacío. Comienza creando el primer reto para los estudiantes.</p>
          </GlassContainer>
        </div>
        <div v-else class="list-grid">
          <GlassContainer v-for="challenge in challenges" :key="challenge.id" class="challenge-card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>{{ challenge.title }}</h3>
                <div class="badges">
                  <span class="badge diff" :class="challenge.difficulty?.toLowerCase()">{{ challenge.difficulty }}</span>
                  <span class="badge points">{{ challenge.points || 100 }} XP</span>
                </div>
              </div>
              <div class="card-actions">
                <button @click="editChallenge(challenge)" class="action-btn edit" title="Editar">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button @click="deleteChallenge(challenge.id)" class="action-btn delete" title="Eliminar">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                </button>
              </div>
            </div>
            
            <div class="meta-row">
              <div class="meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>Vence: {{ formatDate(challenge.due_date) }}</span>
              </div>
            </div>

            <p class="description">{{ challenge.description }}</p>
            
            <div class="requirements">
              <h4>Definition of Done:</h4>
              <ul>
                <li v-for="(req, i) in challenge.requirements" :key="i">{{ req }}</li>
              </ul>
            </div>
          </GlassContainer>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-view {
  max-width: 1200px;
  margin: 0 auto;
}

.view-header {
  margin-bottom: 3rem;
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.header-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--primary), var(--surface-container));
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 10px 25px rgba(99, 102, 241, 0.3);
}

.view-header h1 {
  font-size: 2.5rem;
  font-weight: 500;
  margin-bottom: 0.25rem;
  background: linear-gradient(to right, var(--on-surface), var(--primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.view-header p {
  color: var(--on-surface-variant);
  font-size: 1.1rem;
}

.admin-grid {
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: var(--spacing-section);
  align-items: start;
}

@media (max-width: 1024px) {
  .admin-grid {
    grid-template-columns: 1fr;
  }
}

.form-panel {
  padding: 2rem;
  position: sticky;
  top: 2rem;
  background: var(--glass-bg);
}

.panel-title {
  font-size: 1.4rem;
  font-weight: 500;
  margin-bottom: 1.5rem;
  color: var(--primary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.challenge-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-row {
  display: flex;
  gap: 1rem;
}

.half {
  flex: 1;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-size: 0.85rem;
  color: var(--on-surface-variant);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

input, textarea, select {
  width: 100%;
  padding: 0.85rem 1rem;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  color: var(--on-surface);
  font-family: inherit;
  font-size: 1rem;
  transition: var(--transition);
}

input:focus, textarea:focus, select:focus {
  outline: none;
  border-color: var(--primary);
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.btn-primary {
  flex: 1;
  padding: 0.85rem;
  background: linear-gradient(135deg, var(--primary), var(--surface-container));
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-weight: 500;
  font-size: 1rem;
  cursor: pointer;
  transition: var(--transition);
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 4px 15px rgba(99, 102, 241, 0.2);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.3);
}

.btn-cancel {
  padding: 0.85rem 1.2rem;
  background: rgba(255, 255, 255, 0.5);
  color: var(--on-surface);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-weight: 500;
  transition: var(--transition);
}

.btn-cancel:hover {
  background: white;
}

.alert {
  margin-top: 1.5rem;
  padding: 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  text-align: center;
}

.alert.error {
  background: rgba(244, 63, 94, 0.1);
  color: var(--error);
  border: 1px solid rgba(244, 63, 94, 0.2);
}

.alert.success {
  background: rgba(16, 185, 129, 0.1);
  color: var(--primary);
  border: 1px solid rgba(16, 185, 129, 0.2);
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

.loader, .loader-small {
  border: 3px solid rgba(99, 102, 241, 0.2);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loader { width: 40px; height: 40px; }
.loader-small { width: 20px; height: 20px; border-width: 2px; border-top-color: white; border-color: rgba(255,255,255,0.3); }

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
}

.empty-state .glass-panel {
  padding: 4rem 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.empty-icon {
  color: var(--surface-container-high);
  opacity: 0.5;
}

.empty-state p {
  color: var(--on-surface-variant);
  font-size: 1.1rem;
}

.list-grid {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.challenge-card {
  padding: 2rem;
  background: rgba(255, 255, 255, 0.7);
  transition: var(--transition);
  border: 1px solid rgba(255, 255, 255, 0.9);
}

.challenge-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 15px 35px rgba(31, 38, 135, 0.1);
  border-color: var(--surface-container-high);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.card-title-group h3 {
  font-size: 1.4rem;
  color: var(--on-surface);
  font-weight: 500;
  margin-bottom: 0.5rem;
}

.badges {
  display: flex;
  gap: 0.5rem;
}

.badge {
  font-size: 0.75rem;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-full);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge.points {
  background: rgba(16, 185, 129, 0.15);
  color: var(--primary);
}

.badge.principiante {
  background: rgba(14, 165, 233, 0.15);
  color: var(--surface-tint);
}

.badge.intermedio {
  background: rgba(99, 102, 241, 0.15);
  color: var(--primary);
}

.badge.avanzado {
  background: rgba(244, 63, 94, 0.15);
  color: var(--error);
}

.card-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  background: white;
  border: 1px solid var(--glass-border);
  padding: 0.5rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--on-surface-variant);
  transition: var(--transition);
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn.edit:hover {
  color: var(--primary);
  border-color: var(--primary);
  background: rgba(99, 102, 241, 0.05);
}

.action-btn.delete:hover {
  color: var(--error);
  border-color: var(--error);
  background: rgba(244, 63, 94, 0.05);
}

.meta-row {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  color: var(--outline);
}

.description {
  color: var(--on-surface-variant);
  margin-bottom: 2rem;
  line-height: 1.6;
  font-size: 1.05rem;
}

.requirements h4 {
  font-size: 0.9rem;
  color: var(--outline);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 0.8rem;
}

.requirements ul {
  list-style-type: none;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  background: rgba(255,255,255,0.4);
  padding: 1.25rem;
  border-radius: var(--radius-md);
}

.requirements li {
  position: relative;
  padding-left: 1.5rem;
  color: var(--on-surface);
  font-size: 0.95rem;
  line-height: 1.4;
}

.requirements li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--primary);
  font-weight: bold;
}
</style>
