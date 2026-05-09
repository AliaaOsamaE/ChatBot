// ============================================================
// components/message-bubble/message-bubble.component.ts
// ============================================================
import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage } from '../../models/chat-message.model';
import { TypingIndicatorComponent } from '../typing-indicator/typing-indicator.component';

@Component({
  selector: 'app-message-bubble',
  standalone: true,
  imports: [CommonModule, TypingIndicatorComponent],
  template: `
    <div
      class="bubble-row"
      [class.user-row]="message.role === 'user'"
      [class.assistant-row]="message.role === 'assistant'"
    >
      <!-- Avatar -->
      <div class="avatar" [class.user-avatar]="message.role === 'user'">
        {{ message.role === 'user' ? '🧑' : '🤖' }}
      </div>

      <!-- Bubble -->
      <div
        class="bubble"
        [class.user-bubble]="message.role === 'user'"
        [class.assistant-bubble]="message.role === 'assistant'"
        [class.error-bubble]="message.type === 'error'"
        [class.image-bubble]="message.type === 'image'"
      >
        <!-- Loading state -->
        <app-typing-indicator *ngIf="message.isLoading" />

        <!-- Text content -->
        <span *ngIf="!message.isLoading && message.type === 'text'" class="text-content">
          {{ message.content }}
        </span>

        <!-- Error content -->
        <span *ngIf="!message.isLoading && message.type === 'error'" class="error-content">
          {{ message.content }}
        </span>

        <!-- Generated image -->
        <div *ngIf="!message.isLoading && message.type === 'image'" class="image-wrapper">
          <img
            [src]="imageSrc"
            [alt]="'AI Generated Image'"
            class="generated-image"
            (load)="onImageLoad()"
            (error)="onImageError()"
          />
          <p class="image-caption">AI Generated Image</p>
        </div>

        <!-- Timestamp -->
        <span class="timestamp" *ngIf="!message.isLoading">
          {{ message.timestamp | date:'shortTime' }}
        </span>
      </div>
    </div>
  `,
  styles: [`
    .bubble-row {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      margin-bottom: 18px;
      animation: fadeSlideIn 0.3s ease forwards;
    }

    @keyframes fadeSlideIn {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .user-row {
      flex-direction: row-reverse;
    }

    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      flex-shrink: 0;
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    .bubble {
      max-width: 72%;
      padding: 12px 16px;
      border-radius: 18px;
      position: relative;
      word-break: break-word;
      line-height: 1.55;
      font-size: 0.94rem;
    }

    .user-bubble {
      background: var(--accent);
      color: #fff;
      border-bottom-right-radius: 4px;
    }

    .assistant-bubble {
      background: var(--surface-2);
      color: var(--text-primary);
      border-bottom-left-radius: 4px;
      border: 1px solid var(--border);
    }

    .error-bubble {
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(239, 68, 68, 0.3);
      color: #ef4444;
    }

    .image-bubble {
      padding: 10px;
      background: var(--surface-2);
    }

    .image-wrapper {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .generated-image {
      max-width: 400px;
      width: 100%;
      border-radius: 10px;
      display: block;
      object-fit: cover;
    }

    .image-caption {
      font-size: 0.78rem;
      color: var(--text-muted);
      margin: 0;
      text-align: center;
    }

    .timestamp {
      display: block;
      font-size: 0.7rem;
      color: var(--text-muted);
      margin-top: 6px;
      opacity: 0.7;
    }

    .user-bubble .timestamp {
      color: rgba(255,255,255,0.7);
    }

    .text-content {
      white-space: pre-wrap;
    }
  `],
})
export class MessageBubbleComponent implements OnChanges {
  @Input({ required: true }) message!: ChatMessage;

  imageSrc = '';

  ngOnChanges(): void {
    if (this.message.type === 'image' && this.message.content) {
      this.imageSrc = `data:image/png;base64,${this.message.content}`;
    }
  }

  onImageLoad(): void {
    // Image loaded successfully — could emit event for scrolling
  }

  onImageError(): void {
    this.imageSrc = '';
  }
}
