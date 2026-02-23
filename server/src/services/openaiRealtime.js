import WebSocket from 'ws';
import { agentConfig } from './agentConfig.js';

/**
 * OpenAI Realtime API Session
 * Wraps a WebSocket connection to wss://api.openai.com/v1/realtime
 * and handles bidirectional audio streaming.
 */
export class OpenAIRealtimeSession {
    constructor({ callId, onAudioDelta, onTranscript, onError, onClose }) {
        this.callId = callId;
        this.onAudioDelta = onAudioDelta;
        this.onTranscript = onTranscript;
        this.onError = onError;
        this.onClose = onClose;

        this.ws = null;
        this.connected = false;
        this.responseActive = false;
    }

    /**
     * Open WebSocket connection to OpenAI Realtime API
     */
    async connect() {
        return new Promise((resolve, reject) => {
            const model = 'gpt-4o-realtime-preview';
            const url = `wss://api.openai.com/v1/realtime?model=${model}`;

            this.ws = new WebSocket(url, {
                headers: {
                    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                    'OpenAI-Beta': 'realtime=v1',
                },
            });

            this.ws.on('open', () => {
                console.log(`🔗 [${this.callId}] OpenAI Realtime connected`);
                this.connected = true;
                this._configureSession();
                resolve();
            });

            this.ws.on('message', (data) => {
                try {
                    const event = JSON.parse(data.toString());
                    this._handleServerEvent(event);
                } catch (err) {
                    console.error(`[${this.callId}] Failed to parse OpenAI event:`, err.message);
                }
            });

            this.ws.on('error', (err) => {
                console.error(`❌ [${this.callId}] OpenAI WS error:`, err.message);
                this.connected = false;
                if (this.onError) this.onError(err);
                reject(err);
            });

            this.ws.on('close', (code, reason) => {
                console.log(`🔌 [${this.callId}] OpenAI WS closed (${code}): ${reason}`);
                this.connected = false;
                if (this.onClose) this.onClose();
            });
        });
    }

    /**
     * Send initial session configuration to OpenAI
     */
    _configureSession() {
        const config = agentConfig.get();

        this._send({
            type: 'session.update',
            session: {
                modalities: ['text', 'audio'],
                instructions: config.instructions,
                voice: config.voice,
                input_audio_format: 'pcm16',
                output_audio_format: 'pcm16',
                input_audio_transcription: {
                    model: 'whisper-1',
                },
                turn_detection: {
                    type: 'server_vad',
                    threshold: 0.5,
                    prefix_padding_ms: 300,
                    silence_duration_ms: 500,
                },
            },
        });

        console.log(`⚙️  [${this.callId}] Session configured: voice=${config.voice}`);
    }

    /**
     * Handle events received from OpenAI Realtime API
     */
    _handleServerEvent(event) {
        switch (event.type) {
            case 'session.created':
                console.log(`✅ [${this.callId}] OpenAI session created: ${event.session.id}`);
                break;

            case 'session.updated':
                console.log(`✅ [${this.callId}] OpenAI session updated`);
                break;

            case 'response.audio.delta':
                // event.delta is base64-encoded PCM16 audio chunk
                if (event.delta && this.onAudioDelta) {
                    this.onAudioDelta(event.delta);
                }
                break;

            case 'response.audio.done':
                console.log(`🔊 [${this.callId}] Audio response complete`);
                this.responseActive = false;
                break;

            case 'response.audio_transcript.delta':
                if (this.onTranscript) {
                    this.onTranscript({ role: 'assistant', text: event.delta });
                }
                break;

            case 'conversation.item.input_audio_transcription.completed':
                if (this.onTranscript) {
                    this.onTranscript({ role: 'user', text: event.transcript });
                }
                break;

            case 'response.created':
                this.responseActive = true;
                break;

            case 'error':
                console.error(`❌ [${this.callId}] OpenAI error:`, event.error);
                if (this.onError) this.onError(new Error(event.error?.message || 'OpenAI error'));
                break;

            default:
                // Silently ignore other events (rate_limits, response.done, etc.)
                break;
        }
    }

    /**
     * Send PCM16 audio bytes (as base64) to OpenAI for processing
     * @param {string} base64Audio - Base64-encoded PCM16 audio chunk (24kHz, mono)
     */
    sendAudio(base64Audio) {
        if (!this.connected) return;

        this._send({
            type: 'input_audio_buffer.append',
            audio: base64Audio,
        });
    }

    /**
     * Commit the input audio buffer (tell OpenAI we're done sending input)
     * Only needed when turn_detection is disabled
     */
    commitAudio() {
        if (!this.connected) return;
        this._send({ type: 'input_audio_buffer.commit' });
        this._send({ type: 'response.create' });
    }

    /**
     * Send a text message to trigger a response
     */
    sendTextMessage(text) {
        if (!this.connected) return;

        this._send({
            type: 'conversation.item.create',
            item: {
                type: 'message',
                role: 'user',
                content: [{ type: 'input_text', text }],
            },
        });

        this._send({ type: 'response.create' });
    }

    /**
     * Close the WebSocket connection
     */
    disconnect() {
        if (this.ws && this.connected) {
            this.ws.close();
        }
    }

    _send(payload) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(payload));
        }
    }
}
