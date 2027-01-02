# CreatorFlow Cloudflare Worker AI Proxy

Deploy this worker in ~2 minutes so public Android APKs get Gemini AI without bundling any API key in the client app.

## 1. Prerequisites

```bash
npm install -g wrangler
wrangler login
```

## 2. Create `wrangler.toml` (outside `src/` or inside `cloudflare-worker/`)

```toml
name = "creatorflow-ai-proxy"
main = "ai-proxy.js"
compatibility_date = "2025-01-01"

[vars]
GEMINI_MODEL = "gemini-2.5-flash"
```

## 3. Add Your Secret Key & Deploy

```bash
cd cloudflare-worker
wrangler secret put GEMINI_API_KEY
wrangler deploy
```

Wrangler prints your worker URL (e.g. `https://creatorflow-ai-proxy.your-subdomain.workers.dev`).

## 4. Connect to CreatorFlow Android Builds

Set `VITE_API_BASE_URL` in your CI / `.env.production` build secrets to that Worker URL:

```env
VITE_API_BASE_URL="https://creatorflow-ai-proxy.your-subdomain.workers.dev"
```

All requests from Capacitor (`capacitor://localhost`, `https://localhost`, `http://localhost`) automatically pass CORS and per-IP rate limiting (`30 req/min`).
