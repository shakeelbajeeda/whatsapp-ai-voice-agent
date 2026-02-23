import express from 'express';
import { callManager } from '../services/callManager.js';

export const webhookRouter = express.Router();

/**
 * GET /webhook
 * Meta webhook verification handshake
 */
webhookRouter.get('/', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
        console.log('✅ Webhook verified by Meta');
        res.status(200).send(challenge);
    } else {
        console.warn('❌ Webhook verification failed — check WEBHOOK_VERIFY_TOKEN');
        res.sendStatus(403);
    }
});

/**
 * POST /webhook
 * Receives WhatsApp events — messages, call events, etc.
 */
webhookRouter.post('/', async (req, res) => {
    // Always respond 200 quickly so Meta doesn't retry
    res.sendStatus(200);

    const body = req.body;

    if (!body?.entry) return;

    for (const entry of body.entry) {
        for (const change of entry.changes || []) {
            const value = change.value;
            if (!value) continue;

            // Handle call events
            if (value.calls) {
                for (const call of value.calls) {
                    await handleCallEvent(call, value);
                }
            }

            // Handle standard messages (optional logging)
            if (value.messages) {
                for (const msg of value.messages) {
                    console.log(`📩 Message from ${msg.from}: ${msg.type}`);
                }
            }
        }
    }
});

async function handleCallEvent(call, value) {
    const callId = call.id;
    const status = call.status;
    const fromNumber = call.from || value?.metadata?.phone_number_id;

    console.log(`📞 Call event: [${status}] call_id=${callId} from=${fromNumber}`);

    switch (status) {
        case 'started':
        case 'ringing':
            await callManager.onCallStarted({
                callId,
                fromNumber,
                audioStreamUrl: call.audio_stream_url,
                timestamp: new Date().toISOString(),
            });
            break;

        case 'audio_chunk':
            if (call.audio) {
                await callManager.onAudioChunk(callId, call.audio);
            }
            break;

        case 'ended':
        case 'failed':
        case 'rejected':
            await callManager.onCallEnded(callId, status);
            break;

        default:
            console.log(`ℹ️  Unhandled call status: ${status}`);
    }
}
