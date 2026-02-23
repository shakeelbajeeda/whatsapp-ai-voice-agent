<template>
  <div class="app">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="logo">
        <div class="logo-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.527 3.66 1.44 5.168L2 22l4.832-1.44A9.96 9.96 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2Z" fill="#25D366"/>
            <path d="M9 11.5c.5 1 1.5 2 2.5 2.5l.8-.8c.1-.1.25-.13.38-.07.7.35 1.47.56 2.32.56.28 0 .5.22.5.5v2.27c0 .26-.2.48-.46.5C9.68 17.19 6 13.51 6 9.46c.02-.26.24-.46.5-.46H8.77c.28 0 .5.22.5.5 0 .85.21 1.62.56 2.32.07.14.04.29-.07.38l-.76.8Z" fill="white"/>
          </svg>
        </div>
        <span class="logo-text">AI Voice Agent</span>
      </div>

      <nav class="nav">
        <button
          v-for="item in navItems"
          :key="item.id"
          class="nav-item"
          :class="{ active: activeTab === item.id }"
          @click="activeTab = item.id"
        >
          <span class="nav-icon" v-html="item.icon"></span>
          {{ item.label }}
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="status-indicator" :class="{ online: serverOnline }">
          <span class="dot"></span>
          {{ serverOnline ? 'Server Online' : 'Server Offline' }}
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main">
      <header class="topbar">
        <div class="topbar-left">
          <h1 class="page-title">{{ currentPage.label }}</h1>
          <p class="page-subtitle">{{ currentPage.subtitle }}</p>
        </div>
        <div class="topbar-right">
          <button class="btn btn-outline" @click="refreshData">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            Refresh
          </button>
        </div>
      </header>

      <div class="content">
        <CallDashboard v-if="activeTab === 'dashboard'" :stats="stats" :loading="loading" />
        <ActiveCall v-else-if="activeTab === 'active'" :calls="activeCalls" />
        <CallLogs v-else-if="activeTab === 'logs'" :calls="allCalls" />
        <AgentConfig v-else-if="activeTab === 'config'" />
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { api } from './services/api.js';
import CallDashboard from './components/CallDashboard.vue';
import ActiveCall from './components/ActiveCall.vue';
import CallLogs from './components/CallLogs.vue';
import AgentConfig from './components/AgentConfig.vue';

const activeTab = ref('dashboard');
const stats = ref({ active: 0, total: 0, completed: 0, failed: 0, avgDuration: 0 });
const allCalls = ref([]);
const loading = ref(false);
const serverOnline = ref(false);

const navItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    subtitle: 'Overview and statistics',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  },
  {
    id: 'active',
    label: 'Active Calls',
    subtitle: 'Live call monitoring',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.23 11.7 19.79 19.79 0 0 1 1.07 3.1 2 2 0 0 1 3 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  },
  {
    id: 'logs',
    label: 'Call Logs',
    subtitle: 'Call history and transcripts',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  },
  {
    id: 'config',
    label: 'Agent Config',
    subtitle: 'Customize AI agent settings',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>`,
  },
];

const currentPage = computed(() => navItems.find((n) => n.id === activeTab.value) || navItems[0]);
const activeCalls = computed(() => allCalls.value.filter((c) => c.status === 'active'));

async function refreshData() {
  loading.value = true;
  try {
    const [fetchedStats, fetchedCalls] = await Promise.all([api.getStats(), api.getCalls()]);
    stats.value = fetchedStats;
    allCalls.value = fetchedCalls;
    serverOnline.value = true;
  } catch (err) {
    serverOnline.value = false;
  } finally {
    loading.value = false;
  }
}

let pollInterval;
onMounted(() => {
  refreshData();
  pollInterval = setInterval(refreshData, 5000);
});
onUnmounted(() => clearInterval(pollInterval));
</script>

<style>
/* ===========================
   Global styles & CSS reset
   =========================== */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg-900: #080d12;
  --bg-800: #0f1923;
  --bg-700: #152435;
  --bg-600: #1e3348;
  --border: rgba(255,255,255,0.07);
  --border-hover: rgba(255,255,255,0.14);
  --text-primary: #e8f0fe;
  --text-secondary: #7a9cc4;
  --text-muted: #4a6a8a;
  --green: #25D366;
  --green-dim: rgba(37,211,102,0.15);
  --blue: #3b82f6;
  --blue-dim: rgba(59,130,246,0.15);
  --red: #ef4444;
  --red-dim: rgba(239,68,68,0.12);
  --amber: #f59e0b;
  --amber-dim: rgba(245,158,11,0.12);
  --purple: #a855f7;
  --purple-dim: rgba(168,85,247,0.12);
  --radius: 12px;
  --radius-sm: 8px;
  --shadow: 0 4px 24px rgba(0,0,0,0.4);
}

body {
  font-family: 'Inter', system-ui, sans-serif;
  background: var(--bg-900);
  color: var(--text-primary);
  min-height: 100vh;
  overflow: hidden;
}

/* App layout */
.app {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* ===========================
   Sidebar
   =========================== */
.sidebar {
  width: 230px;
  flex-shrink: 0;
  background: var(--bg-800);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 0;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 20px 20px;
  border-bottom: 1px solid var(--border);
}

.logo-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--green-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.logo-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.2;
}

.nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 500;
  font-family: inherit;
  text-align: left;
  transition: all 0.15s ease;
}

.nav-item:hover {
  background: var(--bg-700);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--green-dim);
  color: var(--green);
}

.nav-icon {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  opacity: 0.85;
}

.sidebar-footer {
  padding: 16px 20px;
  border-top: 1px solid var(--border);
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--text-muted);
}

.status-indicator.online { color: var(--green); }

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--text-muted);
  flex-shrink: 0;
}

.status-indicator.online .dot {
  background: var(--green);
  box-shadow: 0 0 8px rgba(37,211,102,0.6);
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* ===========================
   Main content
   =========================== */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.topbar {
  padding: 20px 28px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-800);
  flex-shrink: 0;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.page-subtitle {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
}

/* ===========================
   Shared UI components
   =========================== */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s ease;
  border: 1px solid transparent;
}

.btn-outline {
  background: transparent;
  border-color: var(--border-hover);
  color: var(--text-secondary);
}

.btn-outline:hover { background: var(--bg-700); color: var(--text-primary); }

.btn-primary {
  background: var(--green);
  color: #000;
  border-color: var(--green);
  font-weight: 600;
}

.btn-primary:hover { opacity: 0.85; }

.btn-danger {
  background: var(--red-dim);
  color: var(--red);
  border-color: rgba(239,68,68,0.2);
}

.btn-danger:hover { background: rgba(239,68,68,0.2); }

.card {
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.badge-green { background: var(--green-dim); color: var(--green); }
.badge-red { background: var(--red-dim); color: var(--red); }
.badge-blue { background: var(--blue-dim); color: var(--blue); }
.badge-amber { background: var(--amber-dim); color: var(--amber); }
.badge-muted { background: rgba(255,255,255,0.06); color: var(--text-muted); }

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-muted);
}

.empty-state svg { margin-bottom: 12px; opacity: 0.3; }
.empty-state p { font-size: 14px; }

/* Scrollbar */
::-webkit-scrollbar { width: 5px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--bg-600); border-radius: 3px; }
</style>
