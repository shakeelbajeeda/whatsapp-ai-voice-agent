/**
 * Agent Configuration Service
 * Manages AI agent settings (instructions, voice, name)
 */

const defaults = {
    name: process.env.AGENT_NAME || 'WhatsApp AI Agent',
    instructions:
        process.env.AGENT_INSTRUCTIONS ||
        'You are a helpful AI assistant for WhatsApp voice calls. Be concise, friendly, and professional. Answer questions clearly and briefly.',
    voice: process.env.AGENT_VOICE || 'alloy',
};

let currentConfig = { ...defaults };

export const agentConfig = {
    get() {
        return { ...currentConfig };
    },

    update(updates = {}) {
        const allowedFields = ['name', 'instructions', 'voice'];
        for (const key of allowedFields) {
            if (updates[key] !== undefined && updates[key] !== '') {
                currentConfig[key] = updates[key];
            }
        }
        console.log('⚙️  Agent config updated:', currentConfig.name);
        return { ...currentConfig };
    },

    reset() {
        currentConfig = { ...defaults };
    },
};
