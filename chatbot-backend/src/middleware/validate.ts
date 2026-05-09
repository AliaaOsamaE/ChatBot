// ============================================================
// middleware/validate.ts — Request validation middleware
// ============================================================
import { Request, Response, NextFunction } from 'express';
import { ApiErrorResponse } from '../types';

/**
 * Validates the /api/chat request body.
 * Ensures 'message' is a non-empty string and 'history' is an array.
 */
export function validateChatRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { message, history } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Validation failed',
      details: "'message' must be a non-empty string.",
    };
    res.status(400).json(errorResponse);
    return;
  }

  if (message.length > 4000) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Validation failed',
      details: "'message' exceeds maximum length of 4000 characters.",
    };
    res.status(400).json(errorResponse);
    return;
  }

  if (!Array.isArray(history)) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Validation failed',
      details: "'history' must be an array.",
    };
    res.status(400).json(errorResponse);
    return;
  }

  next();
}

/**
 * Validates the /api/image request body.
 * Ensures 'prompt' is a non-empty string.
 */
export function validateImageRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Validation failed',
      details: "'prompt' must be a non-empty string.",
    };
    res.status(400).json(errorResponse);
    return;
  }

  if (prompt.length > 500) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'Validation failed',
      details: "'prompt' exceeds maximum length of 500 characters.",
    };
    res.status(400).json(errorResponse);
    return;
  }

  next();
}
