<template>
  <div class="app">
    <header class="header">
      <div class="logo">
        <span class="logo-icon">⚡</span>
        <h1>Square Curator</h1>
      </div>
      <span class="version">v1.0.0</span>
    </header>

    <Dashboard
      :state="state"
      @start="handleStart"
      @stop="handleStop"
      @tone-change="handleToneChange"
    />

    <LogViewer :logs="state.logs" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import Dashboard from './components/Dashboard.vue';
import LogViewer from './components/LogViewer.vue';
import type { AppState, ExtensionMessage, LLMTone } from '../shared/types';

const state = ref<AppState>({
  isRunning: false,
  tone: 'Analytical',
  logs: [],
  postsProcessed: 0,
  postsPublished: 0,
});

// ─── State Sync ──────────────────────────────────────────────────

function onMessage(message: ExtensionMessage) {
  if (message.type === 'STATE_UPDATE') {
    state.value = message.payload as AppState;
  }
}

onMounted(() => {
  // Get initial state from background
  chrome.runtime.sendMessage(
    { type: 'GET_STATE' } as ExtensionMessage,
    (response: AppState | undefined) => {
      if (response) {
        state.value = response;
      }
    },
  );

  // Listen for live state updates
  chrome.runtime.onMessage.addListener(onMessage);
});

onUnmounted(() => {
  chrome.runtime.onMessage.removeListener(onMessage);
});

// ─── Actions ─────────────────────────────────────────────────────

function handleStart() {
  chrome.runtime.sendMessage({
    type: 'START_SCRAPING',
    payload: { tone: state.value.tone },
  } as ExtensionMessage);
}

function handleStop() {
  chrome.runtime.sendMessage({
    type: 'STOP_SCRAPING',
  } as ExtensionMessage);
}

function handleToneChange(tone: LLMTone) {
  state.value.tone = tone;
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  width: 380px;
  min-height: 500px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: #0b0e11;
  color: #eaecef;
  overflow-x: hidden;
}

.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 12px;
  background: linear-gradient(135deg, #1e2329 0%, #181a20 100%);
  border-bottom: 1px solid rgba(243, 186, 47, 0.15);
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-icon {
  font-size: 22px;
  filter: drop-shadow(0 0 8px rgba(243, 186, 47, 0.5));
}

.logo h1 {
  font-size: 16px;
  font-weight: 700;
  background: linear-gradient(135deg, #f3ba2f, #f0b90b);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: -0.3px;
}

.version {
  font-size: 11px;
  color: #848e9c;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(132, 142, 156, 0.1);
}
</style>
