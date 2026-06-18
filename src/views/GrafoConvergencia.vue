<script setup>
import { onMounted, ref, onBeforeUnmount, watch } from 'vue';
import * as d3 from 'd3';
import GlassContainer from '../components/GlassContainer.vue';
import { useAppStore } from '../stores/appStore.js';

const store = useAppStore();
const graphContainer = ref(null);
let simulation = null;
let svg = null;

const buildGraph = () => {
  if (!graphContainer.value) return;

  // Clear previous
  d3.select(graphContainer.value).selectAll('*').remove();

  const width = graphContainer.value.clientWidth || 600;
  const height = 500;
  const nodes = JSON.parse(JSON.stringify(store.uniqueTags.value));
  const links = JSON.parse(JSON.stringify(store.tagLinks.value));

  if (nodes.length === 0) return;

  svg = d3.select(graphContainer.value)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height]);

  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id).distance(120))
    .force('charge', d3.forceManyBody().strength(-250))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(d => 14 + d.count * 2));

  // Edges
  const link = svg.append('g')
    .selectAll('line')
    .data(links)
    .join('line')
    .attr('stroke', 'rgba(74, 85, 104, 0.15)')
    .attr('stroke-width', d => Math.max(1, d.value));

  // Node groups
  const node = svg.append('g')
    .selectAll('g')
    .data(nodes)
    .join('g')
    .call(d3.drag()
      .on('start', (event) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      })
      .on('drag', (event) => {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      })
      .on('end', (event) => {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      })
    );

  // Luminic circles
  node.append('circle')
    .attr('r', d => 10 + d.count * 2.5)
    .attr('fill', 'rgba(255, 255, 255, 0.75)')
    .attr('stroke', 'rgba(255, 255, 255, 0.5)')
    .attr('stroke-width', 2)
    .style('filter', 'drop-shadow(0px 0px 10px rgba(255,255,255,0.9))')
    .style('cursor', 'grab');

  // Labels
  node.append('text')
    .text(d => d.id)
    .attr('x', d => 14 + d.count * 2.5)
    .attr('y', 5)
    .attr('font-family', 'Outfit, sans-serif')
    .attr('font-size', '12px')
    .attr('font-weight', '400')
    .attr('fill', '#1a202c');

  // Frequency badge
  node.append('text')
    .text(d => d.count)
    .attr('text-anchor', 'middle')
    .attr('y', 4)
    .attr('font-family', 'Outfit, sans-serif')
    .attr('font-size', '10px')
    .attr('font-weight', '500')
    .attr('fill', 'rgba(0,0,0,0.4)');

  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    node.attr('transform', d => `translate(${d.x},${d.y})`);
  });
};

onMounted(buildGraph);

// Rebuild when tags change
watch(() => store.uniqueTags.value, buildGraph, { deep: true });

onBeforeUnmount(() => {
  if (simulation) simulation.stop();
});
</script>

<template>
  <div class="grafo-container">
    <header class="page-header">
      <h1>Grafo de Convergencia</h1>
    </header>

    <GlassContainer class="graph-panel">
      <div class="graph-header">
        <h2>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          Red Sintérgica del Conocimiento
        </h2>
        <p class="description">Los nodos representan conceptos de tu Bitácora. El tamaño crece con la frecuencia de uso. Las aristas conectan conceptos empleados en el mismo reto.</p>
      </div>
      <div ref="graphContainer" class="d3-container"></div>
    </GlassContainer>
  </div>
</template>

<style scoped>
.grafo-container {
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-section) / 2);
}
.page-header h1 {
  font-size: 2.2rem;
  font-weight: 300;
}

.graph-panel {
  padding: 1.5rem;
}

.graph-header {
  margin-bottom: 1rem;
}

h2 {
  font-weight: 400;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.05rem;
  margin-bottom: 0.5rem;
}

.description {
  color: var(--on-surface-variant);
  font-size: 0.9rem;
  line-height: 1.5;
}

.d3-container {
  width: 100%;
  min-height: 500px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: var(--radius-md);
  overflow: hidden;
}

@media (max-width: 768px) {
  .page-header h1 { font-size: 1.8rem; }
  .d3-container { min-height: 350px; }
}
</style>
