<script setup>
import { ref, watch, onMounted } from 'vue';
import GlassContainer from '../components/GlassContainer.vue';
import { useAppStore } from '../stores/appStore.js';
import { supabase } from '../lib/supabaseClient';

const store = useAppStore();

const thoughtLog = ref('');
const saveStatus = ref('');
let debounceTimer = null;

const currentChallengeId = ref(null);

onMounted(async () => {
  // Try to get the active challenge from store or fetch the latest
  const { data: challenges } = await supabase.from('challenges').select('id').order('created_at', { ascending: false }).limit(1);
  if (challenges && challenges.length > 0) {
    currentChallengeId.value = challenges[0].id;
  } else {
    currentChallengeId.value = 'placeholder';
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from('thought_logs')
    .select('*')
    .eq('user_id', user.id)
    .eq('challenge_id', currentChallengeId.value)
    .maybeSingle();

  if (!error && data) {
    thoughtLog.value = data.content;
  }
});

watch(thoughtLog, () => {
  if (!currentChallengeId.value) return;
  
  saveStatus.value = 'Escribiendo...';
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    saveStatus.value = 'Guardando...';
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      saveStatus.value = 'No Autenticado';
      return;
    }

    const { error } = await supabase
      .from('thought_logs')
      .upsert({
        user_id: user.id,
        challenge_id: currentChallengeId.value,
        content: thoughtLog.value,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id,challenge_id' });

    if (!error) {
      saveStatus.value = 'Guardado exitosamente';
    } else {
      saveStatus.value = 'Error al guardar';
      console.error('Error saving thought log:', error);
    }
  }, 2000);
});

const newTag = ref('');
const addTag = () => {
  if (newTag.value.trim() && currentChallengeId.value) {
    store.addTag(newTag.value.trim(), currentChallengeId.value);
    newTag.value = '';
  }
};

const newTask = ref('');
const addTask = () => {
  if (newTask.value.trim() && currentChallengeId.value) {
    // Basic detection for task type DOD vs Personal
    const type = newTask.value.toLowerCase().includes('dod') ? 'dod' : 'personal';
    store.addTask(newTask.value.trim(), type, currentChallengeId.value);
    newTask.value = '';
  }
};

const isDragging = ref(false);

const onDragOver = (e) => {
  e.preventDefault();
  isDragging.value = true;
};
const onDragLeave = () => { isDragging.value = false; };
const onDrop = (e) => {
  e.preventDefault();
  isDragging.value = false;
  const files = e.dataTransfer.files;
  for (const file of files) {
    if (file.type.startsWith('image/')) {
      store.addAsset(file);
    }
  }
};

const circumference = 2 * Math.PI * 36; // r=36
</script>

<template>
  <div class="flujo-container">
    <header class="page-header">
      <h1>Espacio de Trabajo</h1>
      <div class="progress-ring-wrapper">
        <svg class="progress-ring" width="56" height="56" viewBox="0 0 80 80">
          <circle class="progress-ring__bg" cx="40" cy="40" r="36" />
          <circle
            class="progress-ring__fill"
            cx="40" cy="40" r="36"
            :stroke-dasharray="circumference"
            :stroke-dashoffset="circumference - (circumference * store.progressPercent) / 100"
          />
        </svg>
        <span class="progress-text">{{ store.progressPercent }}%</span>
      </div>
    </header>

    <div class="grid-layout">
      <div class="left-panel">
        <GlassContainer class="kanban-board">
          <h2>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
            Tareas
          </h2>
          
          <div class="add-task">
            <input v-model="newTask" @keydown.enter="addTask" placeholder="Añadir nueva tarea..." class="floating-input" />
            <button @click="addTask" class="btn-add-task">+</button>
          </div>

          <ul class="task-list">
            <li v-for="task in store.state.tasks" :key="task.id"
                class="task-item" :class="{ done: task.done }"
                @click="store.toggleTask(task.id)">
              <div class="checkbox" :class="{ checked: task.done }">
                <svg v-if="task.done" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <span class="task-text">{{ task.text }}</span>
              <span class="task-type" :class="task.type">{{ task.type }}</span>
              <button class="btn-delete-icon" @click.stop="store.removeTask(task.id)" title="Eliminar tarea">×</button>
            </li>
          </ul>
        </GlassContainer>

        <GlassContainer class="assets-zone">
          <h3>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
            Zona de Archivos
          </h3>
          <div class="drop-zone" :class="{ dragging: isDragging }"
               @dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop">
            <template v-if="store.state.assets.length === 0">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" opacity="0.4"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>Arrastra imágenes aquí</span>
            </template>
            <div v-else class="assets-grid">
              <div v-for="(asset, i) in store.state.assets" :key="i" class="asset-thumb">
                <img :src="asset.url" :alt="asset.name" />
                <span class="asset-name">{{ asset.name }}</span>
                <button class="btn-delete-asset" @click.stop="store.removeAsset(asset.path, i)" title="Eliminar asset">×</button>
              </div>
            </div>
          </div>
        </GlassContainer>
      </div>

      <div class="right-panel">
        <GlassContainer class="bitacora">
          <div class="bitacora-header">
            <h2>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              Registro Arquitectónico
            </h2>
            <span class="save-status">{{ saveStatus }}</span>
          </div>
          <textarea
            v-model="thoughtLog"
            class="frosted-textarea"
            placeholder="Documenta tu arquitectura de pensamiento aquí..."
          ></textarea>

          <div class="tags-section">
            <div class="tags-container">
              <span v-for="(tag, index) in store.state.tags" :key="index" class="chip">
                {{ tag.name }}
                <button class="chip-remove" @click.stop="store.removeTag(index)">×</button>
              </span>
            </div>
            <input v-model="newTag" @keydown.enter="addTag" class="tag-input" placeholder="Añadir etiqueta (Enter)" />
          </div>
        </GlassContainer>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* (Styles are preserved exactly from the beautiful implementation) */
.flujo-container {
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-section) / 2);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-header h1 {
  font-size: 2.2rem;
  font-weight: 300;
}

.progress-ring-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.progress-ring { transform: rotate(-90deg); }
.progress-ring__bg {
  fill: none;
  stroke: rgba(255,255,255,0.3);
  stroke-width: 5;
}
.progress-ring__fill {
  fill: none;
  stroke: var(--primary);
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.6s ease;
}
.progress-text {
  position: absolute;
  font-size: 0.7rem;
  font-weight: 500;
  color: var(--on-surface);
}

.grid-layout {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: calc(var(--spacing-section) / 2);
  flex: 1;
}

.left-panel, .right-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.kanban-board, .assets-zone, .bitacora {
  padding: 1.5rem;
}

h2, h3 {
  font-weight: 400;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.05rem;
}

.task-list { list-style: none; margin-top: 1rem; }

.task-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0.5rem;
  cursor: pointer;
  transition: var(--transition);
  border-radius: var(--radius-sm);
}
.task-item:hover { background: rgba(255, 255, 255, 0.5); }
.task-item.done .task-text {
  text-decoration: line-through;
  opacity: 0.45;
  transition: all 0.4s ease;
}

.task-text { flex: 1; }

.checkbox {
  width: 20px;
  height: 20px;
  min-width: 20px;
  border: 1.5px solid var(--on-surface-variant);
  border-radius: 50%;
  transition: var(--transition);
  display: flex;
  align-items: center;
  justify-content: center;
}
.checkbox.checked {
  background: var(--primary);
  border-color: var(--primary);
}

.task-type {
  font-size: 0.7rem;
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-full);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  opacity: 0.6;
}
.task-type.dod {
  background: rgba(167, 243, 208, 0.5);
  color: var(--primary);
}
.task-type.personal {
  background: rgba(191, 219, 254, 0.5);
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
  opacity: 0;
  transition: var(--transition);
}
.task-item:hover .btn-delete-icon { opacity: 0.5; }
.btn-delete-icon:hover { color: var(--error); opacity: 1 !important; }

.add-task {
  display: flex;
  gap: 0.5rem;
}

.floating-input {
  flex: 1;
  padding: 0.6rem 0.85rem;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  transition: var(--transition);
  color: var(--on-surface);
}
.floating-input:focus {
  background: rgba(255, 255, 255, 0.8);
  border-color: var(--primary);
}

.btn-add-task {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  border: none;
  background: var(--primary);
  color: white;
  cursor: pointer;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition);
}
.btn-add-task:hover { background: var(--primary); transform: translateY(-2px); }

.drop-zone {
  border: 1.5px dashed rgba(255,255,255,0.4);
  border-radius: var(--radius-md);
  padding: 2rem 1rem;
  text-align: center;
  color: var(--outline);
  background: rgba(255, 255, 255, 0.05);
  transition: var(--transition);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-height: 100px;
}
.drop-zone.dragging {
  border-color: var(--primary);
  background: rgba(167, 243, 208, 0.1);
}

.assets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 0.75rem;
  width: 100%;
}
.asset-thumb {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  position: relative;
}
.asset-thumb img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: var(--radius-sm);
  border: 1px solid var(--glass-border);
}
.asset-name {
  font-size: 0.65rem;
  color: var(--outline);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 80px;
}

.btn-delete-asset {
  position: absolute;
  top: -5px;
  right: -5px;
  width: 20px;
  height: 20px;
  background: var(--error);
  color: white;
  border: none;
  border-radius: 50%;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: var(--transition);
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
}
.asset-thumb:hover .btn-delete-asset { opacity: 1; }
.btn-delete-asset:hover { background: var(--error); transform: scale(1.1); }

.bitacora {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.bitacora-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.save-status {
  font-size: 0.8rem;
  color: var(--outline);
}

.frosted-textarea {
  flex: 1;
  width: 100%;
  min-height: 280px;
  background: transparent;
  border: none;
  resize: none;
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.7;
  color: var(--on-surface);
  outline: none;
}
.frosted-textarea::placeholder { color: var(--outline); }

.tags-section {
  margin-top: 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-top: 1px solid var(--glass-border);
  padding-top: 1rem;
  flex-wrap: wrap;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip {
  background: rgba(255, 255, 255, 0.55);
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-full);
  font-size: 0.8rem;
  color: var(--on-surface);
  border: 1px solid var(--glass-border);
  display: flex;
  align-items: center;
  gap: 0.35rem;
  transition: var(--transition);
}
.chip:hover { background: rgba(255,255,255,0.75); }

.chip-remove {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  color: var(--on-surface-variant);
  padding: 0;
  opacity: 0.5;
  transition: var(--transition);
}
.chip-remove:hover { opacity: 1; color: var(--error); }

.tag-input {
  background: transparent;
  border: none;
  outline: none;
  font-family: inherit;
  font-size: 0.85rem;
  color: var(--on-surface-variant);
  flex: 1;
  min-width: 120px;
}
.tag-input::placeholder { color: var(--outline); }

@media (max-width: 1024px) {
  .grid-layout { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .page-header h1 { font-size: 1.8rem; }
}
</style>
