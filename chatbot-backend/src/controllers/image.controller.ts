// ============================================================
// controllers/image.controller.ts — Image generation via HF Router API
// ============================================================
import { Request, Response } from 'express';
import axios from 'axios';
import {
  ImageRequest,
  ImageResponseData,
  ApiResponse,
  ApiErrorResponse,
} from '../types';

const IMAGE_MODEL =
  process.env.IMAGE_MODEL ?? 'black-forest-labs/FLUX.1-schnell';

const HF_IMAGE_URL = `https://router.huggingface.co/hf-inference/models/${IMAGE_MODEL}`;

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

export async function handleImageGeneration(
  req: Request,
  res: Response
): Promise<void> {
  const { prompt } = req.body as ImageRequest;

  if (!process.env.HF_API_TOKEN) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Server misconfigured',
      details: 'Missing Hugging Face API token.',
    };

    res.status(500).json(errorResponse);
    return;
  }

  if (!prompt || !prompt.trim()) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Invalid request',
      details: 'Prompt is required.',
    };

    res.status(400).json(errorResponse);
    return;
  }

  try {
    const hfResponse = await axios.post<ArrayBuffer>(
      HF_IMAGE_URL,
      {
        inputs: prompt.trim(),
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

      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'Image generation failed',
        details: decoded || 'Hugging Face did not return an image.',
      };

      res.status(502).json(errorResponse);
      return;
    }

    const imageBase64 = Buffer.from(hfResponse.data).toString('base64');

    const response: ApiResponse<ImageResponseData> = {
      success: true,
      data: {
        imageBase64,
        prompt: prompt.trim(),
      },
    };

    res.status(200).json(response);
  } catch (err: unknown) {
    console.error('[ImageController] Image generation failed:', err);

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
  }
}