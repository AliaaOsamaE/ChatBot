// ============================================================
// types/index.ts — Shared TypeScript interfaces for backend
// ============================================================

/** A single message in a conversation */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Request body for the /api/chat endpoint */
export interface ChatRequest {
  message: string;
  history: ChatMessage[];  // Previous conversation messages for context/memory
}

/** Request body for the /api/image endpoint */
export interface ImageRequest {
  prompt: string;
}

/** Standardised success response wrapper */
export interface ApiResponse<T = unknown> {
  success: true;
  data: T;
}

/** Standardised error response wrapper */
export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: string;
}

/** Payload returned from the chat endpoint */
export interface ChatResponseData {
  reply: string;
  model: string;
}

/** Payload returned from the image endpoint */
export interface ImageResponseData {
  imageBase64: string;   // base64-encoded PNG/JPEG from Hugging Face
  prompt: string;
}
