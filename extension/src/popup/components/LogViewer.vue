<template>
  <div class="log-viewer">
    <div class="log-header">
      <span class="log-title">Activity Log</span>
      <span class="log-count">{{ logs.length }}</span>
    </div>

    <div class="log-list" ref="logListRef">
      <div
        v-for="entry in logs"
        :key="entry.id"
        :class="['log-entry', `log-${entry.type}`]"
      >
        <span class="log-icon">{{ icons[entry.type] }}</span>
        <div class="log-content">
          <span class="log-message">{{ entry.message }}</span>
          <span class="log-time">{{ formatTime(entry.timestamp) }}</span>
        </div>
      </div>

      <div v-if="logs.length === 0" class="log-empty">
        <span class="empty-icon">📋</span>
        <span>No activity yet. Start curation to see logs here.</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { LogEntry } from '../../shared/types';

defineProps<{
  logs: LogEntry[];
}>();

const logListRef = ref<HTMLElement | null>(null);

const icons: Record<LogEntry['type'], string> = {
  info: 'ℹ️',
  success: '✅',
  error: '❌',
  warning: '⚠️',
};

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
</script>

<style scoped>
.log-viewer {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-top: 1px solid rgba(132, 142, 156, 0.1);
}

.log-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px 8px;
}

.log-title {
  font-size: 12px;
  font-weight: 600;
  color: #848e9c;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.log-count {
  font-size: 10px;
  font-weight: 600;
  color: #848e9c;
  background: rgba(132, 142, 156, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
}

.log-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 12px 12px;
  max-height: 220px;
  scrollbar-width: thin;
  scrollbar-color: rgba(132, 142, 156, 0.2) transparent;
}

.log-list::-webkit-scrollbar {
  width: 4px;
}

.log-list::-webkit-scrollbar-track {
  background: transparent;
}

.log-list::-webkit-scrollbar-thumb {
  background: rgba(132, 142, 156, 0.2);
  border-radius: 2px;
}

.log-entry {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
  border-radius: 6px;
  margin-bottom: 2px;
  transition: background 0.15s;
}

.log-entry:hover {
  background: rgba(30, 35, 41, 0.6);
}

.log-icon {
  font-size: 12px;
  flex-shrink: 0;
  margin-top: 1px;
}

.log-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.log-message {
  font-size: 12px;
  color: #eaecef;
  line-height: 1.4;
  word-break: break-word;
}

.log-time {
  font-size: 10px;
  color: #5e6673;
  font-variant-numeric: tabular-nums;
}

/* Log type colors */
.log-success .log-message { color: #0ecb81; }
.log-error .log-message { color: #f6465d; }
.log-warning .log-message { color: #f3ba2f; }
.log-info .log-message { color: #b7bdc6; }

/* Empty state */
.log-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px 20px;
  color: #5e6673;
  font-size: 12px;
  text-align: center;
}

.empty-icon {
  font-size: 28px;
  opacity: 0.5;
}
</style>
