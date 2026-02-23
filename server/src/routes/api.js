import express from 'express';
import axios from 'axios';
import { callManager } from '../services/callManager.js';
import { agentConfig } from '../services/agentConfig.js';

export const apiRouter = express.Router();

/**
 * GET /api/calls
 * Returns all call sessions (active + history)
 */
apiRouter.get('/calls', (req, res) => {
    const calls = callManager.getAllCalls();
    res.json({ success: true, calls });
});

/**
 * GET /api/calls/:callId
 * Returns a specific call session
 */
apiRouter.get('/calls/:callId', (req, res) => {
    const call = callManager.getCall(req.params.callId);
    if (!call) {
        return res.status(404).json({ success: false, error: 'Call not found' });
    }
    res.json({ success: true, call });
});

/**
 * POST /api/call/initiate
 * Initiate an outbound WhatsApp call
 */
apiRouter.post('/call/initiate', async (req, res) => {
    const { to } = req.body;

    if (!to) {
        return res.status(400).json({ success: false, error: 'Missing "to" phone number' });
    }

    try {
        const response = await axios.post(
            `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}/${process.env.PHONE_NUMBER_ID}/calls`,
            { to },
            {
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        res.json({
            success: true,
            message: `Call initiated to ${to}`,
            data: response.data,
        });
    } catch (error) {
        const errMsg = error.response?.data || error.message;
        console.error('Failed to initiate call:', errMsg);
        res.status(500).json({ success: false, error: errMsg });
    }
});

/**
 * GET /api/config
 * Return current agent configuration
 */
apiRouter.get('/config', (req, res) => {
    res.json({ success: true, config: agentConfig.get() });
});

/**
 * POST /api/config
 * Update agent configuration
 */
apiRouter.post('/config', (req, res) => {
    const { name, instructions, voice } = req.body;
    agentConfig.update({ name, instructions, voice });
    res.json({ success: true, config: agentConfig.get() });
});

/**
 * GET /api/stats
 * Return aggregate call statistics
 */
apiRouter.get('/stats', (req, res) => {
    res.json({ success: true, stats: callManager.getStats() });
});
