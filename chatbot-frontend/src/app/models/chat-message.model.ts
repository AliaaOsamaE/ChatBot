// ============================================================
// models/chat-message.model.ts — Frontend data interfaces
// ============================================================

/** Who sent the message */
export type MessageRole = 'user' | 'assistant';

/** The type of content in a message */
export type MessageType = 'text' | 'image' | 'error';

/**
 * A single message in the chat UI.
 * Used both for display and (for text messages) for building
 * the history array sent to the backend.
 */
export interface ChatMessage {
  id: string;              // Unique ID for Angular trackBy
  role: MessageRole;
  type: MessageType;
  content: string;         // Text content OR base64 image data
  timestamp: Date;
  isLoading?: boolean;     // True while waiting for AI response
}

/**
 * Payload sent to POST /api/chat.
 * history contains only previous *text* messages (no images/errors).
 */
export interface ChatRequest {
  message: string;
  history: Array<{ role: MessageRole; content: string }>;
}

/**
 * Payload sent to POST /api/image.
 */
export interface ImageRequest {
  prompt: string;
}

/** Backend success wrapper */
export interface ApiResponse<T> {
  success: true;
  data: T;
}

/** Backend error wrapper */
export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: string;
}

/** Text generation response data */
export interface ChatResponseData {
  reply: string;
  model: string;
}

/** Image generation response data */
export interface ImageResponseData {
  imageBase64: string;
  prompt: string;
}
