// ============================================================
// services/api.service.ts — HTTP communication with the backend
// ============================================================
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  ChatRequest,
  ImageRequest,
  ApiResponse,
  ApiErrorResponse,
  ChatResponseData,
  ImageResponseData,
} from '../models/chat-message.model';

/**
 * ApiService is the ONLY place in the Angular app that talks to the backend.
 * It NEVER sends the Hugging Face token — that stays on the backend.
 * All sensitive operations happen server-side via the Express proxy.
 */
@Injectable({
  providedIn: 'root',
})
export class ApiService {
  /** Backend base URL — in production, replace with your deployed API URL */
  private readonly baseUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  /**
   * Send a user message to the backend for AI text generation.
   *
   * MEMORY: `history` contains all previous conversation messages.
   * The backend builds a single prompt string from history + new message
   * so the model has context for follow-up questions.
   */
  sendMessage(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Observable<ChatResponseData> {
    const body: ChatRequest = { message, history };

    return this.http
      .post<ApiResponse<ChatResponseData>>(`${this.baseUrl}/chat`, body)
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  /**
   * Request AI image generation from the backend.
   * Returns the base64-encoded image to display in the chat.
   */
  generateImage(prompt: string): Observable<ImageResponseData> {
    const body: ImageRequest = { prompt };

    return this.http
      .post<ApiResponse<ImageResponseData>>(`${this.baseUrl}/image`, body)
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  /**
   * Health check — useful for debugging connection issues.
   */
  healthCheck(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/health`);
  }

  /**
   * Transforms HttpErrorResponse into a user-friendly error string.
   * Backend always returns { success: false, error: string, details?: string }.
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'An unknown error occurred.';

    if (error.error instanceof ErrorEvent) {
      // Network-level error (e.g. backend not running)
      message = `Network error: ${error.error.message}. Is the backend running on port 3000?`;
    } else if (error.error) {
      // Backend returned a structured error response
      const apiError = error.error as ApiErrorResponse;
      message = apiError.details ?? apiError.error ?? error.message;
    } else {
      message = `Server returned ${error.status}: ${error.statusText}`;
    }

    return throwError(() => new Error(message));
  }
}
