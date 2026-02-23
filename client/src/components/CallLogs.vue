<template>
  <div>
    <!-- Filter bar -->
    <div class="filter-bar">
      <div class="filter-btns">
        <button
          v-for="f in filters"
          :key="f.value"
          class="filter-btn"
          :class="{ active: activeFilter === f.value }"
          @click="activeFilter = f.value"
        >
          {{ f.label }}
          <span class="filter-count">{{ countByStatus(f.value) }}</span>
        </button>
      </div>
    </div>

    <!-- Table -->
    <div class="table-wrap" v-if="filteredCalls.length">
      <table class="calls-table">
        <thead>
          <tr>
            <th>Caller</th>
            <th>Call ID</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Started</th>
            <th>Transcript</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="call in filteredCalls" :key="call.callId" @click="selectedCall = call" class="table-row">
            <td class="caller-cell">{{ call.fromNumber || '—' }}</td>
            <td class="id-cell">{{ call.callId.slice(0, 12) }}…</td>
            <td>
              <span class="badge" :class="statusBadge(call.status)">{{ call.status }}</span>
            </td>
            <td>{{ call.duration ? `${call.duration}s` : '—' }}</td>
            <td>{{ formatTime(call.startedAt) }}</td>
            <td>
              <span class="transcript-count" v-if="call.transcript?.length">
                {{ call.transcript.length }} lines
              </span>
              <span class="no-transcript" v-else>—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
      </svg>
      <p>No calls found</p>
    </div>

    <!-- Transcript side panel -->
    <div v-if="selectedCall" class="panel-overlay" @click.self="selectedCall = null">
      <div class="side-panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">{{ selectedCall.fromNumber || 'Unknown' }}</div>
            <div class="panel-sub">{{ selectedCall.callId }}</div>
          </div>
          <button class="close-btn" @click="selectedCall = null">✕</button>
        </div>

        <div class="panel-meta">
          <div class="meta-row">
            <span>Status</span>
            <span class="badge" :class="statusBadge(selectedCall.status)">{{ selectedCall.status }}</span>
          </div>
          <div class="meta-row">
            <span>Duration</span>
            <span>{{ selectedCall.duration ? `${selectedCall.duration}s` : '—' }}</span>
          </div>
          <div class="meta-row">
            <span>Started</span>
            <span>{{ formatTime(selectedCall.startedAt) }}</span>
          </div>
          <div class="meta-row" v-if="selectedCall.error">
            <span>Error</span>
            <span class="error-text">{{ selectedCall.error }}</span>
          </div>
        </div>

        <div class="transcript-section">
          <div class="transcript-header">Conversation Transcript</div>
          <div v-if="selectedCall.transcript?.length" class="transcript-list">
            <div
              class="t-entry"
              v-for="(entry, i) in selectedCall.transcript"
              :key="i"
              :class="entry.role"
            >
              <div class="t-role">{{ entry.role === 'user' ? '👤 User' : '🤖 AI' }}</div>
              <div class="t-text">{{ entry.text }}</div>
              <div class="t-time">{{ formatTime(entry.time) }}</div>
            </div>
          </div>
          <div v-else class="no-transcript">No transcript recorded</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({ calls: { type: Array, default: () => [] } });
const activeFilter = ref('all');
const selectedCall = ref(null);

const filters = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'Failed', value: 'failed' },
];

const filteredCalls = computed(() =>
  activeFilter.value === 'all'
    ? props.calls
    : props.calls.filter((c) => c.status === activeFilter.value)
);

function countByStatus(status) {
  if (status === 'all') return props.calls.length;
  return props.calls.filter((c) => c.status === status).length;
}

function statusBadge(status) {
  return (
    { active: 'badge-green', completed: 'badge-blue', failed: 'badge-red', openai_disconnected: 'badge-amber' }[status] ||
    'badge-muted'
  );
}

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString();
}
</script>

<style scoped>
.filter-bar { display: flex; margin-bottom: 16px; }
.filter-btns { display: flex; gap: 6px; }

.filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: 20px;
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s;
}

.filter-btn:hover { border-color: var(--border-hover); color: var(--text-secondary); }
.filter-btn.active { border-color: var(--green); color: var(--green); background: var(--green-dim); }

.filter-count {
  background: rgba(255,255,255,0.1);
  border-radius: 10px;
  padding: 1px 6px;
  font-size: 10px;
}

.table-wrap {
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}

.calls-table {
  width: 100%;
  border-collapse: collapse;
}

.calls-table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid var(--border);
}

.calls-table td {
  padding: 13px 16px;
  font-size: 13.5px;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border);
}

.table-row { cursor: pointer; transition: background 0.12s; }
.table-row:hover td { background: var(--bg-700); }
.table-row:last-child td { border-bottom: none; }

.caller-cell { color: var(--text-primary); font-weight: 500; }
.id-cell { font-family: monospace; font-size: 12px; }

.transcript-count { color: var(--blue); font-size: 12px; }
.no-transcript { color: var(--text-muted); }

/* Side panel */
.panel-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 100;
  display: flex;
  justify-content: flex-end;
}

.side-panel {
  width: 420px;
  height: 100%;
  background: var(--bg-800);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.panel-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.panel-sub { font-size: 11px; color: var(--text-muted); margin-top: 3px; font-family: monospace; }

.close-btn {
  background: var(--bg-700);
  border: 1px solid var(--border);
  color: var(--text-muted);
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
}

.panel-meta { padding: 16px 20px; border-bottom: 1px solid var(--border); }

.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.error-text { color: var(--red); font-size: 11.5px; }

.transcript-section { flex: 1; overflow-y: auto; padding: 16px 20px; }
.transcript-header { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }

.transcript-list { display: flex; flex-direction: column; gap: 10px; }

.t-entry {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-700);
}

.t-entry.assistant { border-left: 2px solid var(--green); }
.t-entry.user { border-left: 2px solid var(--blue); }

.t-role { font-size: 11px; color: var(--text-muted); margin-bottom: 4px; }
.t-text { font-size: 13px; color: var(--text-primary); line-height: 1.5; }
.t-time { font-size: 10px; color: var(--text-muted); margin-top: 4px; }

.no-transcript { color: var(--text-muted); font-size: 13px; text-align: center; padding: 30px 0; }
</style>
