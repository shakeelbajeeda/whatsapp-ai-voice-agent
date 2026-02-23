<template>
  <div>
    <!-- Stats Grid -->
    <div class="stats-grid">
      <div class="stat-card" v-for="stat in statCards" :key="stat.label">
        <div class="stat-icon" :class="stat.colorClass">
          <span v-html="stat.icon"></span>
        </div>
        <div class="stat-info">
          <div class="stat-value" :class="{ 'loading-shimmer': loading }">
            {{ loading ? '—' : stat.value }}
          </div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>
    </div>

    <!-- Quick actions row -->
    <div class="section-header">
      <h2 class="section-title">Initiate Call</h2>
    </div>

    <div class="card call-form">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">WhatsApp Number</label>
          <input
            v-model="targetNumber"
            class="form-input"
            type="tel"
            placeholder="+1234567890"
          />
        </div>
        <button class="btn btn-primary call-btn" @click="initiateCall" :disabled="calling">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.23 11.7 19.79 19.79 0 0 1 1.07 3.1 2 2 0 0 1 3 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
          {{ calling ? 'Calling…' : 'Start Call' }}
        </button>
      </div>
      <p v-if="callResult" class="call-result" :class="callResult.success ? 'success' : 'error'">
        {{ callResult.message }}
      </p>
    </div>

    <!-- Setup Guide -->
    <div class="section-header">
      <h2 class="section-title">Quick Setup Guide</h2>
    </div>

    <div class="setup-steps">
      <div class="setup-step" v-for="(step, i) in setupSteps" :key="i">
        <div class="step-num">{{ i + 1 }}</div>
        <div class="step-content">
          <div class="step-title">{{ step.title }}</div>
          <div class="step-desc">{{ step.desc }}</div>
        </div>
        <div class="step-badge badge" :class="step.badgeClass">{{ step.badge }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { api } from '../services/api.js';

const props = defineProps({ stats: Object, loading: Boolean });

const targetNumber = ref('');
const calling = ref(false);
const callResult = ref(null);

const statCards = computed(() => [
  {
    label: 'Active Calls',
    value: props.stats?.active ?? 0,
    colorClass: 'icon-green',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.23 11.7 19.79 19.79 0 0 1 1.07 3.1 2 2 0 0 1 3 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  },
  {
    label: 'Total Calls',
    value: props.stats?.total ?? 0,
    colorClass: 'icon-blue',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  },
  {
    label: 'Completed',
    value: props.stats?.completed ?? 0,
    colorClass: 'icon-purple',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
  },
  {
    label: 'Avg Duration',
    value: props.stats?.avgDuration ? `${props.stats.avgDuration}s` : '—',
    colorClass: 'icon-amber',
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  },
]);

const setupSteps = [
  {
    title: 'Copy environment variables',
    desc: 'Copy server/.env.example to server/.env and fill in your OPENAI_API_KEY and WhatsApp tokens.',
    badge: 'Required',
    badgeClass: 'badge-red',
  },
  {
    title: 'Enable WhatsApp Calling',
    desc: 'In Meta Developer Portal → WhatsApp → Phone Numbers → enable calling for your number.',
    badge: 'Meta Portal',
    badgeClass: 'badge-blue',
  },
  {
    title: 'Configure Webhook',
    desc: 'Set your callback URL to https://your-domain.com/webhook and subscribe to the "calls" field.',
    badge: 'Webhook',
    badgeClass: 'badge-amber',
  },
  {
    title: 'Start the servers',
    desc: 'Run `npm run dev` in both /server and /client directories. Use ngrok to expose locally.',
    badge: 'Ready',
    badgeClass: 'badge-green',
  },
];

async function initiateCall() {
  if (!targetNumber.value.trim()) return;
  calling.value = true;
  callResult.value = null;
  try {
    const result = await api.initiateCall(targetNumber.value.trim());
    callResult.value = { success: true, message: result.message || 'Call initiated!' };
    targetNumber.value = '';
  } catch (err) {
    const msg = err.response?.data?.error || err.message || 'Failed to initiate call';
    callResult.value = { success: false, message: msg };
  } finally {
    calling.value = false;
    setTimeout(() => (callResult.value = null), 5000);
  }
}
</script>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 28px;
}

.stat-card {
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: border-color 0.2s;
}

.stat-card:hover { border-color: var(--border-hover); }

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.icon-green { background: var(--green-dim); color: var(--green); }
.icon-blue  { background: var(--blue-dim);  color: var(--blue);  }
.icon-purple{ background: var(--purple-dim);color: var(--purple);}
.icon-amber { background: var(--amber-dim); color: var(--amber); }

.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1;
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
  font-weight: 500;
}

.loading-shimmer {
  opacity: 0.3;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 0.1; }
}

.section-header { margin-bottom: 14px; }
.section-title { font-size: 15px; font-weight: 600; color: var(--text-primary); }

.call-form {
  margin-bottom: 28px;
}

.form-row {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.form-group { flex: 1; }

.form-label {
  display: block;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
  font-weight: 500;
}

.form-input {
  width: 100%;
  padding: 10px 14px;
  background: var(--bg-700);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 14px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
}

.form-input:focus { border-color: var(--green); }
.form-input::placeholder { color: var(--text-muted); }

.call-btn { padding: 10px 20px; white-space: nowrap; }
.call-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.call-result {
  margin-top: 10px;
  font-size: 12.5px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
}

.call-result.success { background: var(--green-dim); color: var(--green); }
.call-result.error   { background: var(--red-dim);   color: var(--red);   }

.setup-steps {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.setup-step {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 18px;
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  margin-bottom: 6px;
  transition: border-color 0.2s;
}

.setup-step:hover { border-color: var(--border-hover); }

.step-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--bg-700);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.step-content { flex: 1; min-width: 0; }
.step-title { font-size: 13.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px; }
.step-desc  { font-size: 12px; color: var(--text-muted); line-height: 1.4; }
</style>
