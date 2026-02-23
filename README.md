# WhatsApp AI Voice Agent

A proof-of-concept that bridges **WhatsApp voice calls** with **OpenAI's Realtime API** (`gpt-4o-realtime-preview`) to create an autonomous AI voice agent.

## Stack

- **Backend** — Node.js + Express, WebSocket (`ws`), Axios
- **Frontend** — Vue 3 + Vite
- **AI** — OpenAI Realtime API (speech-to-speech, Whisper transcription)
- **Telephony** — WhatsApp Cloud API (Meta Graph API v21.0)

## Quick Start

**1. Configure the server**
```bash
cd server
cp .env.example .env
# Fill in OPENAI_API_KEY, WHATSAPP_TOKEN, PHONE_NUMBER_ID, WEBHOOK_VERIFY_TOKEN
```

**2. Run the server**
```bash
cd server && npm install && npm run dev
# Listening on http://localhost:3000
```

**3. Run the client**
```bash
cd client && npm install && npm run dev
# Listening on http://localhost:5173
```

**4. Expose webhook (local dev)**
```bash
ngrok http 3000
# Register https://<id>.ngrok.io/webhook in Meta Developer Console
```

## Key Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `GET/POST` | `/webhook` | Meta webhook (verification + call events) |
| `GET` | `/api/calls` | All call sessions |
| `POST` | `/api/call/initiate` | Initiate outbound call |
| `GET/POST` | `/api/config` | Agent config (name, voice, instructions) |
| `GET` | `/api/stats` | Aggregate call statistics |

## Project Structure

```
whatsapp-openai-poc/
├── server/
│   └── src/
│       ├── index.js              # Entry point
│       ├── routes/               # webhook.js, api.js
│       └── services/             # callManager, openaiRealtime, agentConfig
└── client/
    └── src/
        ├── App.vue               # Layout + polling
        └── components/           # Dashboard, ActiveCall, CallLogs, AgentConfig
```

## Notes

- Call state is **in-memory** — restarts clear history
- WhatsApp audio is **Opus**; OpenAI requires **PCM16 @ 24kHz**. Transcoding is a known TODO
- WhatsApp Calling API is in **limited beta** — simulate calls by POSTing webhook payloads
