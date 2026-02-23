<template>
  <div>
    <div class="card config-card">
      <div class="config-header">
        <div class="config-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
          </svg>
        </div>
        <div>
          <h2 class="config-title">AI Agent Configuration</h2>
          <p class="config-sub">Customize how your voice agent behaves on calls</p>
        </div>
      </div>

      <div class="form-section">
        <div class="form-group">
          <label class="form-label">Agent Name</label>
          <input v-model="form.name" class="form-input" type="text" placeholder="e.g. Aria — Customer Support" />
          <p class="form-hint">This is for your reference only; not spoken to callers.</p>
        </div>

        <div class="form-group">
          <label class="form-label">AI Voice</label>
          <div class="voice-grid">
            <button
              v-for="v in voices"
              :key="v.id"
              class="voice-btn"
              :class="{ selected: form.voice === v.id }"
              @click="form.voice = v.id"
            >
              <div class="voice-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                  <line x1="12" y1="19" x2="12" y2="22"/>
                  <line x1="8" y1="22" x2="16" y2="22"/>
                </svg>
              </div>
              <span class="voice-name">{{ v.name }}</span>
              <span class="voice-desc">{{ v.desc }}</span>
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Agent Instructions</label>
          <textarea
            v-model="form.instructions"
            class="form-input form-textarea"
            rows="8"
            placeholder="You are a helpful AI voice agent for customer support. Be concise, friendly, and professional..."
          ></textarea>
          <p class="form-hint">These instructions define how the AI behaves during calls. Be specific about tone, scope, and any restrictions.</p>
        </div>
      </div>

      <div class="config-actions">
        <button class="btn btn-outline" @click="resetConfig" :disabled="saving">Reset to defaults</button>
        <button class="btn btn-primary" @click="saveConfig" :disabled="saving">
          <svg v-if="!saving" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          {{ saving ? 'Saving…' : 'Save Configuration' }}
        </button>
      </div>

      <div v-if="saveMsg" class="save-msg" :class="saveMsg.type">
        {{ saveMsg.text }}
      </div>
    </div>

    <!-- Info box -->
    <div class="info-box">
      <div class="info-icon">💡</div>
      <div class="info-content">
        <strong>Tips for great voice agents</strong>
        <ul>
          <li>Keep instructions concise — the AI follows them during live calls</li>
          <li>Specify the agent's role, language, and any topics to avoid</li>
          <li>Use "alloy" or "nova" for neutral business tones</li>
          <li>Changes apply to new calls only (not calls already in progress)</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/api.js';

const form = ref({ name: '', instructions: '', voice: 'alloy' });
const saving = ref(false);
const saveMsg = ref(null);

const voices = [
  { id: 'alloy',   name: 'Alloy',   desc: 'Neutral & balanced' },
  { id: 'echo',    name: 'Echo',    desc: 'Clear & precise' },
  { id: 'fable',   name: 'Fable',   desc: 'Warm & engaging' },
  { id: 'nova',    name: 'Nova',    desc: 'Professional' },
  { id: 'onyx',    name: 'Onyx',    desc: 'Deep & confident' },
  { id: 'shimmer', name: 'Shimmer', desc: 'Friendly & bright' },
];

const defaults = {
  name: 'WhatsApp AI Agent',
  instructions: 'You are a helpful AI assistant for WhatsApp voice calls. Be concise, friendly, and professional. Answer questions clearly and briefly. If you don\'t know something, say so honestly.',
  voice: 'alloy',
};

async function loadConfig() {
  try {
    const config = await api.getConfig();
    form.value = { ...config };
  } catch {
    form.value = { ...defaults };
  }
}

async function saveConfig() {
  saving.value = true;
  saveMsg.value = null;
  try {
    await api.saveConfig(form.value);
    saveMsg.value = { type: 'success', text: '✅ Configuration saved successfully!' };
  } catch (err) {
    saveMsg.value = { type: 'error', text: `❌ ${err.message || 'Failed to save'}` };
  } finally {
    saving.value = false;
    setTimeout(() => (saveMsg.value = null), 4000);
  }
}

function resetConfig() {
  form.value = { ...defaults };
}

onMounted(loadConfig);
</script>

<style scoped>
.config-card { max-width: 700px; }

.config-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);
}

.config-icon {
  width: 46px;
  height: 46px;
  background: var(--green-dim);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--green);
  flex-shrink: 0;
}

.config-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.config-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.form-section { display: flex; flex-direction: column; gap: 22px; }

.form-group { display: flex; flex-direction: column; gap: 6px; }

.form-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-input {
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

.form-textarea {
  resize: vertical;
  min-height: 140px;
  line-height: 1.6;
}

.form-hint { font-size: 11.5px; color: var(--text-muted); line-height: 1.4; }

.voice-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.voice-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 12px 14px;
  background: var(--bg-700);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: inherit;
  text-align: left;
  transition: all 0.15s;
}

.voice-btn:hover { border-color: var(--border-hover); }

.voice-btn.selected {
  border-color: var(--green);
  background: var(--green-dim);
}

.voice-icon {
  color: var(--text-muted);
  margin-bottom: 2px;
}

.voice-btn.selected .voice-icon { color: var(--green); }

.voice-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.voice-desc { font-size: 11px; color: var(--text-muted); }

.config-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

.save-msg {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  text-align: center;
}

.save-msg.success { background: var(--green-dim); color: var(--green); }
.save-msg.error   { background: var(--red-dim);   color: var(--red);   }

.info-box {
  display: flex;
  gap: 14px;
  background: var(--bg-800);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px;
  margin-top: 16px;
  max-width: 700px;
}

.info-icon { font-size: 20px; flex-shrink: 0; padding-top: 2px; }

.info-content { flex: 1; }
.info-content strong { font-size: 13px; color: var(--text-primary); display: block; margin-bottom: 8px; }

.info-content ul {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.info-content li {
  font-size: 12.5px;
  color: var(--text-muted);
  line-height: 1.4;
  padding-left: 14px;
  position: relative;
}

.info-content li::before {
  content: '•';
  position: absolute;
  left: 0;
  color: var(--green);
}
</style>
