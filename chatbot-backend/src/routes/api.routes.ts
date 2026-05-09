// ============================================================
// routes/api.routes.ts — All API route definitions
// ============================================================
import { Router } from 'express';
import { handleChat } from '../controllers/chat.controller';
import { handleImageGeneration } from '../controllers/image.controller';
import { validateChatRequest, validateImageRequest } from '../middleware/validate';

const router = Router();

/**
 * POST /api/chat
 * Text generation with conversation memory.
 * Body: { message: string, history: ChatMessage[] }
 */
router.post('/chat', validateChatRequest, handleChat);

/**
 * POST /api/image
 * AI image generation from a text prompt.
 * Body: { prompt: string }
 */
router.post('/image', validateImageRequest, handleImageGeneration);

/**
 * GET /api/health
 * Simple health check — useful for deployment monitoring.
 */
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      textModel: process.env.TEXT_MODEL ?? 'mistralai/Mistral-7B-Instruct-v0.2',
      imageModel: process.env.IMAGE_MODEL ?? 'stabilityai/stable-diffusion-xl-base-1.0',
    },
  });
});

export default router;
