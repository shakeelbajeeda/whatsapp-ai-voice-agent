import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { webhookRouter } from './routes/webhook.js';
import { apiRouter } from './routes/api.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/webhook', webhookRouter);
app.use('/api', apiRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🤖 WhatsApp AI Voice Agent Server`);
  console.log(`✅ Running on http://localhost:${PORT}`);
  console.log(`📌 Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`📡 API endpoint:     http://localhost:${PORT}/api\n`);
});
