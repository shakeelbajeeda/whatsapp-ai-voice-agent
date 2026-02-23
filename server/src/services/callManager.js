import { OpenAIRealtimeSession } from './openaiRealtime.js';
import axios from 'axios';

/**
 * Call Manager
 * Manages active call sessions and bridges WhatsApp audio to OpenAI Realtime API
 */

// In-memory store: callId → CallSession
const sessions = new Map();

// Call history (includes ended calls)
const callHistory = [];

const MAX_HISTORY = 100;

class CallSession {
    constructor({ callId, fromNumber, audioStreamUrl, timestamp }) {
        this.callId = callId;
        this.fromNumber = fromNumber;
        this.audioStreamUrl = audioStreamUrl;
        this.startedAt = timestamp;
        this.endedAt = null;
        this.status = 'active';
        this.duration = null;
        this.transcript = [];       // [{role, text, time}]
        this.openaiSession = null;
        this.audioChunksReceived = 0;
        this.audioChunksSent = 0;
        this.error = null;
    }

    addTranscriptEntry(role, text) {
        this.transcript.push({ role, text, time: new Date().toISOString() });
    }

    toJSON() {
        return {
            callId: this.callId,
            fromNumber: this.fromNumber,
            status: this.status,
            startedAt: this.startedAt,
            endedAt: this.endedAt,
            duration: this.duration,
            audioChunksReceived: this.audioChunksReceived,
            audioChunksSent: this.audioChunksSent,
            transcript: this.transcript,
            error: this.error,
        };
    }
}

export const callManager = {
    /**
     * Called when a WhatsApp call starts
     */
    async onCallStarted({ callId, fromNumber, audioStreamUrl, timestamp }) {
        if (sessions.has(callId)) {
            console.warn(`⚠️  Call ${callId} already exists`);
            return;
        }

        const session = new CallSession({ callId, fromNumber, audioStreamUrl, timestamp });
        sessions.set(callId, session);
        console.log(`📞 [${callId}] New call from ${fromNumber}`);

        // Create and connect OpenAI Realtime session
        const openaiSession = new OpenAIRealtimeSession({
            callId,

            // When OpenAI sends back AI audio, forward to WhatsApp
            onAudioDelta: async (base64Audio) => {
                session.audioChunksSent++;
                await sendAudioToWhatsApp(callId, audioStreamUrl, base64Audio);
            },

            // Log transcripts
            onTranscript: ({ role, text }) => {
                if (text) {
                    session.addTranscriptEntry(role, text);
                    console.log(`💬 [${callId}] [${role}]: ${text}`);
                }
            },

            onError: (err) => {
                session.error = err.message;
                console.error(`❌ [${callId}] OpenAI error: ${err.message}`);
            },

            onClose: () => {
                if (session.status === 'active') {
                    callManager.onCallEnded(callId, 'openai_disconnected');
                }
            },
        });

        session.openaiSession = openaiSession;

        try {
            await openaiSession.connect();
            console.log(`✅ [${callId}] AI agent ready for call`);
        } catch (err) {
            console.error(`❌ [${callId}] Failed to connect to OpenAI:`, err.message);
            session.status = 'failed';
            session.error = err.message;
        }
    },

    /**
     * Called when a WhatsApp audio chunk arrives
     * @param {string} callId
     * @param {string} audioData - base64-encoded audio from WhatsApp
     */
    async onAudioChunk(callId, audioData) {
        const session = sessions.get(callId);
        if (!session || session.status !== 'active') return;
        if (!session.openaiSession?.connected) return;

        session.audioChunksReceived++;

        // WhatsApp audio is Opus-encoded; for demo purposes we pass raw base64.
        // In production, transcode Opus → PCM16 (24kHz, mono) before forwarding.
        // See audioTranscoder.js for the transcoding utility.
        session.openaiSession.sendAudio(audioData);
    },

    /**
     * Called when a WhatsApp call ends
     */
    async onCallEnded(callId, reason = 'ended') {
        const session = sessions.get(callId);
        if (!session) return;

        const now = new Date();
        session.status = reason === 'ended' ? 'completed' : reason;
        session.endedAt = now.toISOString();

        if (session.startedAt) {
            const ms = now - new Date(session.startedAt);
            session.duration = Math.round(ms / 1000);
        }

        // Disconnect from OpenAI
        if (session.openaiSession) {
            session.openaiSession.disconnect();
        }

        console.log(`📵 [${callId}] Call ended (${reason}) — ${session.duration}s`);

        // Move to history
        sessions.delete(callId);
        callHistory.unshift(session.toJSON());
        if (callHistory.length > MAX_HISTORY) callHistory.splice(MAX_HISTORY);
    },

    /**
     * Return all sessions (active + recent history)
     */
    getAllCalls() {
        const active = [...sessions.values()].map((s) => s.toJSON());
        return [...active, ...callHistory];
    },

    getCall(callId) {
        return sessions.get(callId)?.toJSON() || callHistory.find((c) => c.callId === callId) || null;
    },

    getStats() {
        const active = sessions.size;
        const total = active + callHistory.length;
        const completed = callHistory.filter((c) => c.status === 'completed').length;
        const failed = callHistory.filter((c) => c.status === 'failed').length;
        const avgDuration =
            callHistory.filter((c) => c.duration).reduce((a, c) => a + c.duration, 0) /
            (callHistory.filter((c) => c.duration).length || 1);

        return { active, total, completed, failed, avgDuration: Math.round(avgDuration) };
    },
};

/**
 * Forward AI-generated audio back to the WhatsApp call
 *
 * In the real WhatsApp Calling API, you would stream audio
 * to the audioStreamUrl provided when the call started.
 * This function sends a POST with the audio chunk.
 */
async function sendAudioToWhatsApp(callId, streamUrl, base64Audio) {
    if (!streamUrl) {
        // Silent: audio stream URL not available in webhook simulation
        return;
    }

    try {
        await axios.post(
            streamUrl,
            { audio: base64Audio, encoding: 'pcm16', sample_rate: 24000 },
            {
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            }
        );
    } catch (err) {
        // Don't crash on audio send failures
        if (err.response?.status !== 404) {
            console.error(`⚠️  [${callId}] Failed to send audio to WhatsApp:`, err.message);
        }
    }
}
