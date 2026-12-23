# Orbitto Sarvam AI Backend Proxy

This lightweight, zero-dependency Node.js server securely connects the **Orbitto** chat widget to **Sarvam AI** (`https://api.sarvam.ai/v2/chat/completions`) without exposing your API key in frontend JavaScript.

## Setup & Run (PowerShell)

1. Copy the example environment file:
   ```powershell
   cd d:\lumos_maxima-main\lumos_maxima-main\server
   Copy-Item .env.example .env
   ```
2. Open `server\.env` and replace `your_sarvam_api_key_here` with your key from the [Sarvam AI Dashboard](https://dashboard.sarvam.ai/).
3. Start the proxy server (requires Node.js 18+):
   ```powershell
   node server.js
   ```
4. Keep that terminal running and reload `http://127.0.0.1:5500/lumos_maxima-main/index.html`.  
   The Orbitto chat header will switch from **`Demo mode`** to **`Sarvam AI`** when connected.

## Endpoints

- `GET /api/health` — Returns `{ ok, provider, model, configured }` (never exposes the API key).
- `POST /api/chat` — Sends `{ messages, sessionId, pageContext }` to Sarvam AI with Orbitto's Indian local-guide system prompt and session affinity caching (`x-session-affinity`).

## Notes

- If the proxy is offline or `SARVAM_API_KEY` is missing, Orbitto automatically falls back to local demo replies so the UI stays functional.
- To switch models, set `SARVAM_MODEL` in `server/.env` (default: `sarvam-105b-conversations`; also supports `sarvam-105b`).
