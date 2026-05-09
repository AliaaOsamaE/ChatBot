// ============================================================
// controllers/chat.controller.ts — Text chat + Image generation via HF Router API
// ============================================================
import { Request, Response } from 'express';
import axios from 'axios';
import {
  ChatRequest,
  ChatMessage,
  ChatResponseData,
  ImageResponseData,
  ApiResponse,
  ApiErrorResponse,
} from '../types';

const TEXT_MODEL =
  process.env.TEXT_MODEL ?? 'meta-llama/Llama-3.1-8B-Instruct';

const IMAGE_MODEL =
  process.env.IMAGE_MODEL ?? 'black-forest-labs/FLUX.1-schnell';

const HF_CHAT_URL = 'https://router.huggingface.co/v1/chat/completions';

const HF_IMAGE_URL = `https://router.huggingface.co/hf-inference/models/${IMAGE_MODEL}`;

function buildMessages(
  history: ChatMessage[] = [],
  newMessage: string
): { role: 'user' | 'assistant'; content: string }[] {
  const messages = history.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  messages.push({
    role: 'user',
    content: newMessage,
  });

  return messages;
}

function getHeaderAsString(value: unknown): string {
  if (Array.isArray(value)) {
    return String(value[0] ?? '');
  }

  return String(value ?? '');
}

function decodeBufferLike(data: unknown): string {
  if (!data) return '';

  if (Buffer.isBuffer(data)) {
    return data.toString('utf-8');
  }

  if (data instanceof ArrayBuffer) {
    return Buffer.from(data).toString('utf-8');
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    'data' in data &&
    (data as { type?: unknown }).type === 'Buffer' &&
    Array.isArray((data as { data?: unknown }).data)
  ) {
    return Buffer.from((data as { data: number[] }).data).toString('utf-8');
  }

  if (typeof data === 'string') {
    return data;
  }

  try {
    return JSON.stringify(data);
  } catch {
    return '';
  }
}

function parseHFError(data: unknown, fallback: string): string {
  const decoded = decodeBufferLike(data);

  if (!decoded) return fallback;

  try {
    const parsed = JSON.parse(decoded);

    if (typeof parsed?.error === 'string') {
      return parsed.error;
    }

    if (typeof parsed?.message === 'string') {
      return parsed.message;
    }

    return JSON.stringify(parsed);
  } catch {
    return decoded;
  }
}

function isImageRequest(message: string): boolean {
  const imageTriggers = [
    'generate image',
    'generate an image',
    'generate a image',
    'create image',
    'create an image',
    'create a image',
    'draw',
    'show me',
    'picture of',
    'image of',
    'generate picture',
    'generate a picture',
    'generate art',
    'create art',
    'imagine',
    'visualize',
  ];

  const lowerMessage = message.toLowerCase();

  return imageTriggers.some((trigger) => lowerMessage.includes(trigger));
}

function extractImagePrompt(message: string): string {
  const cleaners = [
    /["']/g,
    /generate\s+(?:an?\s+)?image\s*:?\s*(?:of\s+)?/i,
    /create\s+(?:an?\s+)?image\s*:?\s*(?:of\s+)?/i,
    /draw\s+(?:an?\s+)?/i,
    /show\s+me\s+(?:an?\s+)?/i,
    /picture\s+(?:of\s+)?/i,
    /image\s+(?:of\s+)?/i,
    /generate\s+(?:an?\s+)?picture\s*:?\s*(?:of\s+)?/i,
    /create\s+(?:an?\s+)?picture\s*:?\s*(?:of\s+)?/i,
    /imagine\s+/i,
    /visualize\s+/i,
  ];

  let prompt = message;

  for (const cleaner of cleaners) {
    prompt = prompt.replace(cleaner, '');
  }

  return prompt.trim() || 'abstract art';
}

async function generateImage(prompt: string): Promise<string> {
  const hfResponse = await axios.post<ArrayBuffer>(
    HF_IMAGE_URL,
    {
      inputs: prompt,
      parameters: {
        guidance_scale: 7.5,
        num_inference_steps: 30,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.HF_API_TOKEN}`,
        'Content-Type': 'application/json',
        Accept: 'image/png',
      },
      responseType: 'arraybuffer',
      timeout: 120000,
    }
  );

  const contentType = getHeaderAsString(hfResponse.headers['content-type']);

  if (!contentType.startsWith('image/')) {
    const decoded = decodeBufferLike(hfResponse.data);
    throw new Error(decoded || 'Hugging Face did not return an image.');
  }

  return Buffer.from(hfResponse.data).toString('base64');
}

export async function handleChat(req: Request, res: Response): Promise<void> {
  const { message, history = [] } = req.body as ChatRequest;

  if (!process.env.HF_API_TOKEN) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Server misconfigured',
      details: 'Missing Hugging Face API token.',
    };

    res.status(500).json(errorResponse);
    return;
  }

  if (!message || !message.trim()) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Invalid request',
      details: 'Message is required.',
    };

    res.status(400).json(errorResponse);
    return;
  }

  if (isImageRequest(message)) {
    try {
      const prompt = extractImagePrompt(message);
      const imageBase64 = await generateImage(prompt);

      const response: ApiResponse<ImageResponseData> = {
        success: true,
        data: {
          imageBase64,
          prompt,
        },
      };

      res.status(200).json(response);
      return;
    } catch (err: unknown) {
      console.error('[ChatController] Image generation failed:', err);

      if (axios.isAxiosError(err)) {
        const status = err.response?.status ?? 500;
        const hfMessage = parseHFError(err.response?.data, err.message);

        const userMessage =
          status === 503
            ? 'The image model is loading. Please try again.'
            : status === 429
            ? 'Rate limit exceeded. Please wait before generating another image.'
            : status === 401 || status === 403
            ? 'Invalid or unauthorized Hugging Face API token.'
            : `Image generation failed: ${hfMessage}`;

        const errorResponse: ApiErrorResponse = {
          success: false,
          error: 'Image generation failed',
          details: userMessage,
        };

        res.status(status).json(errorResponse);
        return;
      }

      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'Image generation failed',
        details:
          err instanceof Error
            ? err.message
            : 'An unexpected server error occurred.',
      };

      res.status(500).json(errorResponse);
      return;
    }
  }

  try {
    const hfResponse = await axios.post(
      HF_CHAT_URL,
      {
        model: TEXT_MODEL,
        messages: buildMessages(history, message),
        max_tokens: 512,
        temperature: 0.7,
        top_p: 0.9,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.HF_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      }
    );

    const reply: string =
      hfResponse.data?.choices?.[0]?.message?.content?.trim() ??
      'No response generated.';

    const response: ApiResponse<ChatResponseData> = {
      success: true,
      data: {
        reply,
        model: TEXT_MODEL,
      },
    };

    res.status(200).json(response);
  } catch (err: unknown) {
    console.error('[ChatController] Text generation failed:', err);

    if (axios.isAxiosError(err)) {
      const status = err.response?.status ?? 500;
      const hfMessage = parseHFError(err.response?.data, err.message);

      const userMessage =
        status === 503
          ? 'The AI model is loading. Please try again.'
          : status === 429
          ? 'Rate limit exceeded. Please wait before trying again.'
          : status === 401 || status === 403
          ? 'Invalid or unauthorized Hugging Face API token.'
          : `Hugging Face API error: ${hfMessage}`;

      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'Text generation failed',
        details: userMessage,
      };

      res.status(status).json(errorResponse);
      return;
    }

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Text generation failed',
      details:
        err instanceof Error
          ? err.message
          : 'An unexpected server error occurred.',
    };

    res.status(500).json(errorResponse);
  }
}