// ============================================================
// services/chat.service.ts — Chat state management
// ============================================================
import { Injectable, signal, computed } from '@angular/core';
import { ApiService } from './api.service';
import {
  ChatMessage,
  MessageRole,
} from '../models/chat-message.model';

/**
 * ChatService manages the full chat state:
 * - Message list (displayed in the UI)
 * - Loading state
 * - Chat history (sent to backend for conversation memory)
 *
 * Uses Angular Signals for reactive state (Angular 17+).
 */
@Injectable({
  providedIn: 'root',
})
export class ChatService {
  // ── State signals ───────────────────────────────────────────
  private _messages = signal<ChatMessage[]>([
    {
      id: this.generateId(),
      role: 'assistant',
      type: 'text',
      content: "Hello! I'm your AI assistant. You can chat with me or ask me to generate an image by starting your message with **\"generate image:\"**",
      timestamp: new Date(),
    },
  ]);

  private _isLoading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  // ── Public computed signals ─────────────────────────────────
  readonly messages = this._messages.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  /** History for the backend — only text messages (no images/errors) */
  readonly history = computed(() =>
    this._messages()
      .filter((m) => m.type === 'text' && !m.isLoading)
      .map((m) => ({ role: m.role as MessageRole, content: m.content }))
  );

  constructor(private api: ApiService) {}

  /**
   * Main entry point — handles both text and image requests.
   *
   * If the message starts with "generate image:" it routes to the
   * image controller. Otherwise it goes to the chat controller.
   *
   * IMAGE DETECTION EXAMPLES:
   *   "generate image: a sunset over mountains" → image
   *   "Hello, how are you?"                     → text
   */
  async sendMessage(userInput: string): Promise<void> {
    if (!userInput.trim() || this._isLoading()) return;

    const trimmed = userInput.trim();
    const isImageRequest = /^generate\s+image:\s*/i.test(trimmed);

    // Add the user's message to the chat immediately
    this.addMessage('user', 'text', trimmed);
    this._isLoading.set(true);
    this._error.set(null);

    // Add a loading placeholder for the assistant
    const loadingId = this.addLoadingMessage();

    try {
      if (isImageRequest) {
        await this.handleImageRequest(trimmed, loadingId);
      } else {
        await this.handleTextRequest(trimmed, loadingId);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong.';
      this.replaceLoadingMessage(loadingId, 'assistant', 'error', `⚠️ ${message}`);
      this._error.set(message);
    } finally {
      this._isLoading.set(false);
    }
  }

  /** Clears all messages and resets to initial greeting */
  clearChat(): void {
    this._messages.set([
      {
        id: this.generateId(),
        role: 'assistant',
        type: 'text',
        content: "Chat cleared! How can I help you?",
        timestamp: new Date(),
      },
    ]);
    this._error.set(null);
  }

  // ── Private helpers ─────────────────────────────────────────

  private async handleTextRequest(
    message: string,
    loadingId: string
  ): Promise<void> {
    // history() already excludes the loading placeholder
    const currentHistory = this.history();
    // Remove the very last message (the user's current message) from history
    // because the backend receives it separately as "message"
    const historyWithoutLast = currentHistory.slice(0, -1);

    const data = await this.api
      .sendMessage(message, historyWithoutLast)
      .toPromise();

    if (data) {
      this.replaceLoadingMessage(loadingId, 'assistant', 'text', data.reply);
    }
  }

  private async handleImageRequest(
    rawPrompt: string,
    loadingId: string
  ): Promise<void> {
    // Strip the "generate image:" prefix to get just the prompt
    const prompt = rawPrompt.replace(/^generate\s+image:\s*/i, '').trim();

    const data = await this.api.generateImage(prompt).toPromise();

    if (data) {
      this.replaceLoadingMessage(
        loadingId,
        'assistant',
        'image',
        data.imageBase64
      );
    }
  }

  private addMessage(
    role: 'user' | 'assistant',
    type: ChatMessage['type'],
    content: string
  ): string {
    const id = this.generateId();
    this._messages.update((msgs) => [
      ...msgs,
      { id, role, type, content, timestamp: new Date() },
    ]);
    return id;
  }

  private addLoadingMessage(): string {
    const id = this.generateId();
    this._messages.update((msgs) => [
      ...msgs,
      {
        id,
        role: 'assistant',
        type: 'text',
        content: '',
        timestamp: new Date(),
        isLoading: true,
      },
    ]);
    return id;
  }

  private replaceLoadingMessage(
    id: string,
    role: 'user' | 'assistant',
    type: ChatMessage['type'],
    content: string
  ): void {
    this._messages.update((msgs) =>
      msgs.map((m) =>
        m.id === id
          ? { ...m, role, type, content, isLoading: false }
          : m
      )
    );
  }

  private generateId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}
