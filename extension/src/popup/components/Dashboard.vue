<template>
  <div class="dashboard">
    <!-- Stats Row -->
    <div class="stats">
      <div class="stat-card">
        <span class="stat-value">{{ state.postsProcessed }}</span>
        <span class="stat-label">Processed</span>
      </div>
      <div class="stat-card accent">
        <span class="stat-value">{{ state.postsPublished }}</span>
        <span class="stat-label">Published</span>
      </div>
    </div>

    <!-- Tone Selector -->
    <div class="control-group">
      <label class="control-label">LLM Tone</label>
      <div class="tone-grid">
        <button
          v-for="tone in tones"
          :key="tone"
          :class="['tone-btn', { active: state.tone === tone }]"
          @click="$emit('tone-change', tone)"
          :disabled="state.isRunning"
        >
          {{ toneEmoji[tone] }} {{ tone }}
        </button>
      </div>
    </div>

    <!-- Main Action Button -->
    <div class="action-area">
      <button
        v-if="!state.isRunning"
        class="action-btn start"
        @click="$emit('start')"
      >
        <span class="btn-icon">▶</span>
        Start Curation
      </button>
      <button
        v-else
        class="action-btn stop"
        @click="$emit('stop')"
      >
        <span class="btn-icon">■</span>
        Stop
      </button>

      <div :class="['status-indicator', { active: state.isRunning }]">
        <span class="status-dot"></span>
        {{ state.isRunning ? 'Running' : 'Idle' }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AppState, LLMTone } from '../../shared/types';

defineProps<{
  state: AppState;
}>();

defineEmits<{
  start: [];
  stop: [];
  'tone-change': [tone: LLMTone];
}>();

const tones: LLMTone[] = [
  'Analytical',
  'FOMO',
  'Educational',
  'Bullish',
  'Bearish',
  'Neutral',
];

const toneEmoji: Record<LLMTone, string> = {
  Analytical: '🔬',
  FOMO: '🚀',
  Educational: '📚',
  Bullish: '🐂',
  Bearish: '🐻',
  Neutral: '⚖️',
};
</script>

<style scoped>
.dashboard {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Stats */
.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.stat-card {
  background: rgba(30, 35, 41, 0.8);
  border: 1px solid rgba(132, 142, 156, 0.12);
  border-radius: 10px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.2s;
}

.stat-card:hover {
  border-color: rgba(132, 142, 156, 0.25);
}

.stat-card.accent {
  border-color: rgba(243, 186, 47, 0.2);
  background: rgba(243, 186, 47, 0.04);
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #eaecef;
  line-height: 1;
}

.stat-card.accent .stat-value {
  color: #f3ba2f;
}

.stat-label {
  font-size: 11px;
  color: #848e9c;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Tone Selector */
.control-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  font-weight: 600;
  color: #848e9c;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.tone-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.tone-btn {
  background: rgba(30, 35, 41, 0.8);
  border: 1px solid rgba(132, 142, 156, 0.12);
  border-radius: 8px;
  color: #848e9c;
  font-size: 11px;
  font-weight: 500;
  padding: 8px 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.tone-btn:hover:not(:disabled) {
  border-color: rgba(243, 186, 47, 0.3);
  color: #eaecef;
  background: rgba(243, 186, 47, 0.06);
}

.tone-btn.active {
  border-color: #f3ba2f;
  color: #f3ba2f;
  background: rgba(243, 186, 47, 0.1);
  box-shadow: 0 0 12px rgba(243, 186, 47, 0.1);
}

.tone-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Action Button */
.action-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
}

.action-btn {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.action-btn.start {
  background: linear-gradient(135deg, #f3ba2f, #f0b90b);
  color: #0b0e11;
  box-shadow: 0 4px 16px rgba(243, 186, 47, 0.25);
}

.action-btn.start:hover {
  box-shadow: 0 4px 24px rgba(243, 186, 47, 0.4);
  transform: translateY(-1px);
}

.action-btn.stop {
  background: rgba(246, 70, 93, 0.15);
  color: #f6465d;
  border: 1px solid rgba(246, 70, 93, 0.3);
}

.action-btn.stop:hover {
  background: rgba(246, 70, 93, 0.25);
}

.btn-icon {
  font-size: 12px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #848e9c;
  font-weight: 500;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #848e9c;
  transition: background 0.3s;
}

.status-indicator.active .status-dot {
  background: #0ecb81;
  box-shadow: 0 0 8px rgba(14, 203, 129, 0.5);
  animation: pulse 2s ease-in-out infinite;
}

.status-indicator.active {
  color: #0ecb81;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
