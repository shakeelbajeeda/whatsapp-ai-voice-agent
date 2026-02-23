<template>
  <div>
    <!-- Active calls -->
    <div v-if="calls.length > 0" class="calls-list">
      <div class="call-card" v-for="call in calls" :key="call.callId">
        <!-- Header -->
        <div class="call-header">
          <div class="caller-info">
            <div class="avatar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <div>
              <div class="caller-number">{{ call.fromNumber || 'Unknown number' }}</div>
              <div class="caller-id">Call ID: {{ call.callId }}</div>
            </div>
          </div>
          <div class="call-status">
            <span class="badge badge-green">
              <span class="live-dot"></span>
              Live
            </span>
            <span class="call-duration">{{ elapsed(call.startedAt) }}</span>
          </div>
        </div>

        <!-- Audio visualizer -->
        <div class="audio-viz">
          <div class="bars">
            <div class="bar" v-for="i in 12" :key="i" :style="{ animationDelay: `${i * 0.08}s` }"></div>
          </div>
          <span class="viz-label">AI is listening…</span>
        </div>

        <!-- Stats -->
        <div class="call-stats">
          <div class="stat-item">
            <span class="stat-k">Audio In</span>
            <span class="stat-v">{{ call.audioChunksReceived }} chunks</span>
          </div>
          <div class="stat-item">
            <span class="stat-k">Audio Out</span>
            <span class="stat-v">{{ call.audioChunksSent }} chunks</span>
          </div>
          <div class="stat-item">
            <span class="stat-k">Transcripts</span>
            <span class="stat-v">{{ call.transcript?.length || 0 }} entries</span>
          </div>
        </div>

        <!-- Transcript -->
        <div v-if="call.transcript?.length" class="transcript-box">
          <div class="transcript-title">Transcript</div>
          <div
            class="transcript-entry"
            v-for="(entry, i) in call.transcript.slice(-10)"
            :key="i"
            :class="entry.role"
          >
            <span class="role-tag">{{ entry.role === 'user' ? '👤 User' : '🤖 AI' }}</span>
            <span class="entry-text">{{ entry.text }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else class="empty-state">
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.23 11.7 19.79 19.79 0 0 1 1.07 3.1 2 2 0 0 1 3 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
      </svg>
      <p>No active calls at this moment</p>
      <p style="font-size:12px; margin-top:6px;">Calls appear here when someone calls your WhatsApp Business number</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

defineProps({ calls: { type: Array, default: () => [] } });

const now = ref(Date.now());
let timer;
onMounted(() => { timer = setInterval(() => (now.value = Date.now()), 1000); });
onUnmounted(() => clearInterval(timer));

function elapsed(startedAt) {
  if (!startedAt) return '0s';
  const secs = Math.floor((now.value - new Date(startedAt).getTime()) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
</script>

<style scoped>
.calls-list { display: flex; flex-direction: column; gap: 16px; }

.call-card {
  background: var(--bg-800);
  border: 1px solid rgba(37,211,102,0.2);
  border-radius: var(--radius);
  padding: 20px;
  box-shadow: 0 0 30px rgba(37,211,102,0.05);
}

.call-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.caller-info { display: flex; align-items: center; gap: 12px; }

.avatar {
  width: 42px;
  height: 42px;
  background: var(--bg-700);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

.caller-number { font-size: 15px; font-weight: 600; color: var(--text-primary); }
.caller-id { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

.call-status { display: flex; align-items: center; gap: 12px; }

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--green);
  animation: pulse-dot 1s infinite;
}

.call-duration { font-size: 22px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }

.audio-viz {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  background: var(--bg-700);
  border-radius: var(--radius-sm);
  margin-bottom: 16px;
}

.bars { display: flex; align-items: center; gap: 3px; height: 28px; }

.bar {
  width: 3px;
  background: var(--green);
  border-radius: 2px;
  animation: bar-wave 1.2s ease-in-out infinite;
  min-height: 4px;
}

@keyframes bar-wave {
  0%, 100% { height: 4px; opacity: 0.4; }
  50% { height: 24px; opacity: 1; }
}

.viz-label { font-size: 12px; color: var(--text-muted); }

.call-stats {
  display: flex;
  gap: 24px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.stat-item { display: flex; flex-direction: column; gap: 3px; }
.stat-k { font-size: 11px; color: var(--text-muted); font-weight: 500; }
.stat-v { font-size: 14px; font-weight: 600; color: var(--text-primary); }

.transcript-box { }
.transcript-title { font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.05em; }

.transcript-entry {
  display: flex;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 6px;
  line-height: 1.4;
}

.transcript-entry.assistant { color: var(--text-primary); }

.role-tag { font-size: 11px; flex-shrink: 0; opacity: 0.85; }
.entry-text { flex: 1; }
</style>
