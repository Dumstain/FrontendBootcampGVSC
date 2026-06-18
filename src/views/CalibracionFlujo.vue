<script setup>
import { ref, computed, onMounted } from 'vue';
import GlassContainer from '../components/GlassContainer.vue';
import { useAppStore } from '../stores/appStore';
import { supabase } from '../lib/supabaseClient';

const store = useAppStore();

const currentChallengeId = ref(null);
const friction = ref(3);
const plannedTime = ref(120);
const actualTime = ref(120);
const isSaving = ref(false);

onMounted(async () => {
  const { data: challenges } = await supabase.from('challenges').select('id').order('created_at', { ascending: false }).limit(1);
  if (challenges && challenges.length > 0) {
    currentChallengeId.value = challenges[0].id;
  }
});

const history = computed(() => {
  return store.state.calibrations.map((cal, i) => ({
    friction: cal.friction,
    ratio: cal.ratio,
    label: `Intento ${i + 1}`
  }));
});

const timeRatio = computed(() => {
  if (plannedTime.value === 0) return 1;
  return +(actualTime.value / plannedTime.value).toFixed(2);
});

const statusText = computed(() => {
  const f = +friction.value;
  const r = timeRatio.value;
  if (f >= 4 || r > 1.5) return 'Sobrecarga';
  if (f <= 2 && r < 0.8) return 'Automatización';
  return 'Zona de Flujo';
});

const saveCalibration = async () => {
  if (!currentChallengeId.value) return;
  isSaving.value = true;
  await store.addCalibration({
    challenge_id: currentChallengeId.value,
    friction: friction.value,
    planned_time: plannedTime.value,
    actual_time: actualTime.value,
    ratio: timeRatio.value,
    status_label: statusText.value
  });
  isSaving.value = false;
};

const statusClass = computed(() => {
  if (statusText.value === 'Sobrecarga') return 'overload';
  if (statusText.value === 'Automatización') return 'boredom';
  return 'flow';
});

// SVG chart dimensions
const chartW = 520;
const chartH = 320;
const padL = 50;
const padR = 20;
const padT = 30;
const padB = 40;
const plotW = chartW - padL - padR;
const plotH = chartH - padT - padB;

const scaleX = (ratio) => padL + Math.min(Math.max((ratio / 2.5) * plotW, 0), plotW);
const scaleY = (f) => padT + plotH - ((f - 1) / 4) * plotH;

const currentX = computed(() => scaleX(timeRatio.value));
const currentY = computed(() => scaleY(+friction.value));
</script>

<template>
  <div class="calibracion-container">
    <header class="page-header">
      <h1>Métricas de Rendimiento</h1>
    </header>

    <div class="content-grid">
      <GlassContainer class="chart-panel">
        <h2>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          Análisis de Complejidad
        </h2>

        <svg :width="chartW" :height="chartH" class="scatter-chart">
          <!-- Zones -->
          <rect :x="padL" :y="padT" :width="plotW * 0.45" :height="plotH * 0.45" rx="8" fill="rgba(191,219,254,0.15)" />
          <text :x="padL + 10" :y="padT + 20" fill="#1e40af" font-size="10" opacity="0.6">Automatización</text>

          <rect :x="padL + plotW * 0.3" :y="padT + plotH * 0.25" :width="plotW * 0.45" :height="plotH * 0.5" rx="8" fill="rgba(167,243,208,0.15)" />
          <text :x="padL + plotW * 0.35" :y="padT + plotH * 0.45" fill="#065f46" font-size="10" opacity="0.6">Zona de Flujo</text>

          <rect :x="padL + plotW * 0.55" :y="padT + plotH * 0.55" :width="plotW * 0.45" :height="plotH * 0.45" rx="8" fill="rgba(254,202,202,0.15)" />
          <text :x="padL + plotW * 0.6" :y="padT + plotH * 0.7" fill="#991b1b" font-size="10" opacity="0.6">Sobrecarga</text>

          <!-- Grid lines -->
          <line v-for="i in 5" :key="'gy'+i" :x1="padL" :y1="scaleY(i)" :x2="padL + plotW" :y2="scaleY(i)" stroke="rgba(0,0,0,0.06)" stroke-dasharray="4" />
          <line v-for="i in 5" :key="'gx'+i" :x1="padL + (plotW / 5) * i" :y1="padT" :x2="padL + (plotW / 5) * i" :y2="padT + plotH" stroke="rgba(0,0,0,0.06)" stroke-dasharray="4" />

          <!-- Axes -->
          <line :x1="padL" :y1="padT" :x2="padL" :y2="padT + plotH" stroke="var(--on-surface-variant)" stroke-width="1" />
          <line :x1="padL" :y1="padT + plotH" :x2="padL + plotW" :y2="padT + plotH" stroke="var(--on-surface-variant)" stroke-width="1" />

          <!-- Axis labels -->
          <text :x="padL - 35" :y="padT + plotH / 2" fill="var(--on-surface-variant)" font-size="11" text-anchor="middle" transform="rotate(-90, 15, 190)">Fricción</text>
          <text :x="padL + plotW / 2" :y="chartH - 5" fill="var(--on-surface-variant)" font-size="11" text-anchor="middle">Tiempo (ratio actual/planeado)</text>

          <!-- Y-axis ticks -->
          <text v-for="i in 5" :key="'yt'+i" :x="padL - 8" :y="scaleY(i) + 4" fill="var(--outline)" font-size="10" text-anchor="end">{{ i }}</text>

          <!-- X-axis ticks -->
          <text v-for="i in 5" :key="'xt'+i" :x="padL + (plotW / 5) * i" :y="padT + plotH + 16" fill="var(--outline)" font-size="10" text-anchor="middle">{{ (0.5 * i).toFixed(1) }}</text>

          <!-- Historical points -->
          <g v-for="(pt, i) in history" :key="'h'+i">
            <circle :cx="scaleX(pt.ratio)" :cy="scaleY(pt.friction)" r="5" fill="rgba(74,85,104,0.3)" stroke="rgba(74,85,104,0.5)" stroke-width="1" />
            <text :x="scaleX(pt.ratio) + 8" :y="scaleY(pt.friction) + 4" font-size="9" fill="var(--outline)">{{ pt.label }}</text>
          </g>

          <!-- Current point -->
          <circle :cx="currentX" :cy="currentY" r="8" :fill="statusClass === 'flow' ? 'rgba(167,243,208,0.8)' : statusClass === 'overload' ? 'rgba(254,202,202,0.8)' : 'rgba(191,219,254,0.8)'" stroke="var(--on-surface)" stroke-width="1.5" style="transition: all 0.5s ease; filter: drop-shadow(0 0 6px rgba(0,0,0,0.15));" />
          <text :x="currentX + 12" :y="currentY + 4" font-size="10" font-weight="500" fill="var(--on-surface)" style="transition: all 0.5s ease;">Actual</text>
        </svg>
      </GlassContainer>

      <div class="controls-panel">
        <GlassContainer class="controls">
          <h3>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            Controles
          </h3>
          <div class="input-group">
            <label>Nivel de Fricción: <strong>{{ friction }}</strong>/5</label>
            <input type="range" min="1" max="5" v-model="friction" class="slider" />
          </div>
          <div class="input-group">
            <label>Tiempo Planeado (min)</label>
            <input type="number" v-model="plannedTime" class="number-input" />
          </div>
          <div class="input-group">
            <label>Tiempo Real (min)</label>
            <input type="number" v-model="actualTime" class="number-input" />
          </div>
          <div class="input-group">
            <label>Ratio: <strong>{{ timeRatio }}x</strong></label>
          </div>
          <button class="btn-save-calib" @click="saveCalibration" :disabled="isSaving || !currentChallengeId">
            {{ isSaving ? 'Guardando...' : 'Registrar Calibración' }}
          </button>
        </GlassContainer>

        <GlassContainer class="status-card">
          <div class="status-indicator" :class="statusClass">
            {{ statusText }}
          </div>
        </GlassContainer>
      </div>
    </div>

    <!-- Mini-Tutorial Interactivo -->
    <GlassContainer class="tutorial-panel">
      <h3>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
        ¿Cómo interpretar tus Métricas?
      </h3>
      <div class="tutorial-grid">
        <div class="tut-card flow-tut">
          <h4>Zona de Flujo (Verde)</h4>
          <p>Tiempo Ratio cercano a 1.0 y fricción moderada (3). Significa que el reto estaba perfectamente alineado a tus habilidades actuales. ¡El aprendizaje óptimo ocurre aquí!</p>
        </div>
        <div class="tut-card overload-tut">
          <h4>Sobrecarga (Rojo)</h4>
          <p>Te tomó mucho más tiempo del planeado (Ratio > 1.5) y sufriste mucha fricción cognitiva (4-5). Cuidado: esto puede llevar a la frustración y el burnout. Necesitas romper el problema en piezas más pequeñas.</p>
        </div>
        <div class="tut-card boredom-tut">
          <h4>Automatización (Azul)</h4>
          <p>Lo resolviste en tiempo récord y con fricción casi nula (1-2). El reto fue demasiado fácil. Esto es bueno para repasar, pero no te hará crecer técnicamente.</p>
        </div>
      </div>
    </GlassContainer>
  </div>
</template>

<style scoped>
.calibracion-container {
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-section) / 2);
}
.page-header h1 {
  font-size: 2.2rem;
  font-weight: 300;
}

.content-grid {
  display: grid;
  grid-template-columns: 3fr 1fr;
  gap: calc(var(--spacing-section) / 2);
}

.chart-panel, .controls, .status-card {
  padding: 1.5rem;
}

.controls-panel {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

h2, h3 {
  font-weight: 400;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.05rem;
}

.scatter-chart {
  width: 100%;
  max-width: 520px;
  height: auto;
}

.input-group {
  margin-bottom: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.input-group label { font-size: 0.9rem; color: var(--on-surface-variant); }
.input-group strong { color: var(--on-surface); }

.slider { accent-color: var(--on-surface); width: 100%; }

.number-input {
  padding: 0.5rem 0.7rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.4);
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  color: var(--on-surface);
  transition: var(--transition);
}
.number-input:focus {
  background: rgba(255,255,255,0.7);
  box-shadow: 0 0 0 2px rgba(167,243,208,0.3);
}

.status-indicator {
  padding: 1rem;
  border-radius: var(--radius-sm);
  font-weight: 500;
  text-align: center;
  font-size: 1rem;
  transition: var(--transition);
}
.status-indicator.flow { background: rgba(167, 243, 208, 0.35); color: var(--primary); }
.status-indicator.overload { background: rgba(254, 202, 202, 0.35); color: var(--error); }
.status-indicator.boredom { background: rgba(191, 219, 254, 0.35); color: var(--surface-tint); }

.btn-save-calib {
  width: 100%;
  padding: 0.75rem;
  background: var(--on-surface);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-weight: 500;
  cursor: pointer;
  margin-top: 1rem;
  transition: var(--transition);
}
.btn-save-calib:hover:not(:disabled) { background: #2d3748; transform: translateY(-2px); }
.btn-save-calib:disabled { opacity: 0.5; cursor: not-allowed; }

.tutorial-panel {
  padding: 2rem;
  margin-top: 1rem;
  background: rgba(255, 255, 255, 0.6);
}

.tutorial-panel h3 {
  color: var(--on-surface);
  margin-bottom: 1.5rem;
}

.tutorial-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}

.tut-card {
  padding: 1.5rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border);
}

.tut-card h4 {
  font-size: 1.05rem;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.tut-card p {
  font-size: 0.9rem;
  color: var(--on-surface-variant);
  line-height: 1.6;
}

.flow-tut { background: rgba(167, 243, 208, 0.15); border-color: rgba(167, 243, 208, 0.5); }
.flow-tut h4 { color: #065f46; }

.overload-tut { background: rgba(254, 202, 202, 0.15); border-color: rgba(254, 202, 202, 0.5); }
.overload-tut h4 { color: #991b1b; }

.boredom-tut { background: rgba(191, 219, 254, 0.15); border-color: rgba(191, 219, 254, 0.5); }
.boredom-tut h4 { color: #1e40af; }

@media (max-width: 1024px) {
  .content-grid { grid-template-columns: 1fr; }
  .tutorial-grid { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .page-header h1 { font-size: 1.8rem; }
}
</style>
