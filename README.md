# AI Chatbot — Angular + Node.js + Hugging Face

A production-ready AI chatbot with text generation and image generation,
built with Angular 17+ (standalone components) + Node.js/Express + Hugging Face Inference API.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   BROWSER (Angular)                      │
│                                                          │
│  ChatWindowComponent                                     │
│    └── MessageBubbleComponent  ← Renders messages        │
│    └── TypingIndicatorComponent ← Loading animation      │
│                                                          │
│  ChatService (signal-based state)                        │
│    └── messages[], isLoading, history (computed)         │
│                                                          │
│  ApiService (HttpClient)                                 │
│    └── POST /api/chat   → backend                        │
│    └── POST /api/image  → backend                        │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP (no HF token in requests!)
┌────────────────────▼────────────────────────────────────┐
│              NODE.JS / EXPRESS BACKEND                   │
│                                                          │
│  /api/chat   → chat.controller.ts                        │
│                └── builds Mistral [INST] prompt          │
│                └── calls HF Inference API (with token)   │
│                └── returns { reply, model }              │
│                                                          │
│  /api/image  → image.controller.ts                       │
│                └── calls HF SDXL model                   │
│                └── converts binary → base64              │
│                └── returns { imageBase64, prompt }       │
│                                                          │
│  HF_API_TOKEN lives ONLY in .env — never sent to browser │
└────────────────────┬────────────────────────────────────┘
                     │ HTTPS (token in Authorization header)
┌────────────────────▼────────────────────────────────────┐
│           HUGGING FACE INFERENCE API                     │
│  Text:  mistralai/Mistral-7B-Instruct-v0.2               │
│  Image: stabilityai/stable-diffusion-xl-base-1.0         │
└─────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
chatbot-backend/
├── src/
│   ├── index.ts                    # Express app entry point
│   ├── types/
│   │   └── index.ts                # Shared TypeScript interfaces
│   ├── middleware/
│   │   └── validate.ts             # Request validation middleware
│   ├── controllers/
│   │   ├── chat.controller.ts      # Text generation logic
│   │   └── image.controller.ts     # Image generation logic
│   └── routes/
│       └── api.routes.ts           # Route definitions
├── .env.example                    # Copy to .env and fill in token
├── .gitignore                      # Excludes .env and node_modules
├── package.json
└── tsconfig.json

chatbot-frontend/
├── src/
│   ├── main.ts                     # Bootstrap
│   ├── index.html
│   ├── styles.scss                 # Global styles + CSS variables
│   └── app/
│       ├── app.component.ts        # Root component
│       ├── app.config.ts           # provideHttpClient
│       ├── models/
│       │   └── chat-message.model.ts   # TypeScript interfaces
│       ├── services/
│       │   ├── api.service.ts      # HTTP calls to backend
│       │   └── chat.service.ts     # State management (Signals)
│       └── components/
│           ├── chat-window/
│           │   └── chat-window.component.ts   # Main UI
│           ├── message-bubble/
│           │   └── message-bubble.component.ts
│           └── typing-indicator/
│               └── typing-indicator.component.ts
├── angular.json
├── tsconfig.json
└── tsconfig.app.json
```

---

## Quick Start

### 1. Backend Setup
```bash
cd chatbot-backend
npm install
cp .env.example .env
# Edit .env → set HF_API_TOKEN=hf_your_token_here
npm run dev
# → Server running on http://localhost:3000
```

### 2. Frontend Setup
```bash
cd chatbot-frontend
npm install
ng serve
# → App running on http://localhost:4200
```

---

## Conversation Memory — How It Works

**Memory is stateless on the server.** There are no sessions.

Instead, Angular stores the full chat history as a `Signal<ChatMessage[]>`.
Every time the user sends a message, `ChatService` computes a `history` array
(previous text messages only) and sends it to the backend **with** the new message.

```
User sends: "What's the capital of France?"
  → history: []
  → AI: "Paris."

User sends: "What's its population?"
  → history: [
      { role: "user",      content: "What's the capital of France?" },
      { role: "assistant", content: "Paris." }
    ]
  → Backend builds Mistral prompt:
      <s>[INST] What's the capital of France? [/INST] Paris.</s>
      <s>[INST] What's its population? [/INST]
  → AI understands "its" refers to Paris ✓
```

**Limitation:** Free-tier Mistral context window is ~4k–8k tokens.
Very long conversations may lose early context. For production, trim history
to the last 10–20 messages.

---

## Image Generation

Type messages starting with `generate image:` to trigger image generation:
```
generate image: a cyberpunk city at night, neon lights, rain
```
The prefix is stripped and only the actual prompt is sent to Stable Diffusion XL.

---

## Security

| Concern | Solution |
|---------|----------|
| API token exposure | Token stored only in `.env`, never sent to browser |
| CORS | Backend restricts to `CORS_ORIGIN` (localhost:4200 by default) |
| Input validation | Backend validates all request bodies before forwarding to HF |
| Token in git | `.env` is in `.gitignore` |

---

## Environment Variables

**Backend `.env`:**
```env
HF_API_TOKEN=hf_...        # Required — Hugging Face API token
PORT=3000                  # Optional — defaults to 3000
CORS_ORIGIN=http://localhost:4200  # Optional
TEXT_MODEL=mistralai/Mistral-7B-Instruct-v0.2    # Optional
IMAGE_MODEL=stabilityai/stable-diffusion-xl-base-1.0  # Optional
```

---

## API Endpoints

### `POST /api/chat`
```json
// Request
{ "message": "Hello!", "history": [{ "role": "user", "content": "..." }] }

// Response
{ "success": true, "data": { "reply": "Hi there!", "model": "mistralai/..." } }
```

### `POST /api/image`
```json
// Request
{ "prompt": "a sunset over mountains" }

// Response
{ "success": true, "data": { "imageBase64": "iVBOR...", "prompt": "..." } }
```

### `GET /api/health`
```json
{ "success": true, "data": { "status": "ok", "timestamp": "..." } }
```

---

## Recommended Hugging Face Models

### Text Generation (free tier)
| Model | Notes |
|-------|-------|
| `mistralai/Mistral-7B-Instruct-v0.2` | Fast, capable, instruction-tuned |
| `HuggingFaceH4/zephyr-7b-beta` | Great for chat |
| `meta-llama/Llama-3.2-3B-Instruct` | Smaller, faster |

### Image Generation (free tier)
| Model | Notes |
|-------|-------|
| `stabilityai/stable-diffusion-xl-base-1.0` | High quality |
| `runwayml/stable-diffusion-v1-5` | Faster, more available |
| `black-forest-labs/FLUX.1-schnell` | State of the art |

---

## Deployment

### Backend — Railway / Render / Fly.io
1. Push `chatbot-backend/` to a GitHub repo
2. Connect to Railway/Render
3. Set environment variables in the dashboard (never commit `.env`)
4. Deploy

### Frontend — Vercel / Netlify
1. Update `baseUrl` in `api.service.ts` to your deployed backend URL
2. Run `ng build --configuration production`
3. Deploy `dist/chatbot-frontend/browser/` to Vercel/Netlify

### Docker (optional)
```dockerfile
# Backend Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json .
RUN npm ci --only=production
COPY dist/ ./dist/
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

---

## Request Flow (End-to-End)

```
1. User types message → presses Enter / Send button
2. ChatWindowComponent calls ChatService.sendMessage(text)
3. ChatService adds user bubble, adds loading bubble (typing indicator)
4. ChatService calls ApiService.sendMessage(text, history)
5. ApiService sends POST to http://localhost:3000/api/chat
6. Backend validates request
7. Backend builds Mistral [INST] prompt from history + message
8. Backend calls Hugging Face API with Authorization: Bearer hf_...
9. HF returns { generated_text: "..." }
10. Backend strips formatting artifacts, returns { success, data }
11. ApiService maps response to ChatResponseData
12. ChatService replaces loading bubble with AI reply bubble
13. ChatWindowComponent scrolls to bottom (AfterViewChecked)
14. New message is added to history Signal for the next request
```
