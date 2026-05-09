// ============================================================
// components/chat-window/chat-window.component.ts
// ============================================================
import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewChecked,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { MessageBubbleComponent } from '../message-bubble/message-bubble.component';

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [CommonModule, FormsModule, MessageBubbleComponent],
  template: `
    <div class="chat-shell">
      <!-- ── Header ── -->
      <header class="chat-header">
        <div class="header-left">
          <div class="status-dot" [class.loading]="chatService.isLoading()"></div>
          <div class="header-info">
            <h1 class="header-title">AI Assistant</h1>
            <span class="header-sub">
              {{ chatService.isLoading() ? 'Thinking…' : 'Online' }}
            </span>
          </div>
        </div>
        <div class="header-actions">
          <button
            class="clear-btn"
            (click)="clearChat()"
            title="Clear conversation"
            [disabled]="chatService.isLoading()"
          >
            ✕ Clear
          </button>
          <button class="theme-btn" (click)="toggleTheme()" title="Toggle theme">
            {{ isDark ? '☀️' : '🌙' }}
          </button>
        </div>
      </header>

      <!-- ── Messages area ── -->
      <main class="messages-area" #messagesArea>
        <div class="messages-inner">
          <app-message-bubble
            *ngFor="let msg of chatService.messages(); trackBy: trackById"
            [message]="msg"
          />
        </div>
      </main>

      <!-- ── Hint banner ── -->
      <div class="hint-bar" *ngIf="showHint">
        💡 Tip: Start with <code>generate image:</code> to create AI images
        <button class="hint-close" (click)="showHint = false">✕</button>
      </div>

      <!-- ── Input area ── -->
      <footer class="input-area">
        <div class="input-wrapper">
          <textarea
            #inputEl
            class="message-input"
            [(ngModel)]="inputText"
            (keydown.enter)="onEnterKey($any($event))"
            placeholder="Type a message or 'generate image: a cat in space'…"
            rows="1"
            [disabled]="chatService.isLoading()"
            (input)="autoResize()"
          ></textarea>

          <button
            class="send-btn"
            (click)="send()"
            [disabled]="!inputText.trim() || chatService.isLoading()"
            title="Send message"
          >
            <span *ngIf="!chatService.isLoading()">➤</span>
            <span *ngIf="chatService.isLoading()" class="spinner"></span>
          </button>
        </div>

        <p class="char-count" [class.near-limit]="inputText.length > 3500">
          {{ inputText.length }} / 4000
        </p>
      </footer>
    </div>
  `,
  styles: [`
    /* ── Layout ─────────────────────────────────────────── */
    .chat-shell {
      display: flex;
      flex-direction: column;
      height: 100vh;
      max-width: 860px;
      margin: 0 auto;
      background: var(--surface-1);
      position: relative;
    }

    /* ── Header ─────────────────────────────────────────── */
    .chat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 20px;
      background: var(--surface-2);
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
      backdrop-filter: blur(10px);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .status-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #22c55e;
      box-shadow: 0 0 0 3px rgba(34,197,94,0.2);
      flex-shrink: 0;
      transition: background 0.3s;
    }

    .status-dot.loading {
      background: var(--accent);
      animation: pulse 1.2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0.4; }
    }

    .header-title {
      font-family: var(--font-display);
      font-size: 1.1rem;
      font-weight: 700;
      margin: 0;
      color: var(--text-primary);
      letter-spacing: -0.02em;
    }

    .header-sub {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .header-info {
      display: flex;
      flex-direction: column;
    }

    .header-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    .clear-btn {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text-muted);
      padding: 6px 12px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.8rem;
      transition: all 0.2s;
    }

    .clear-btn:hover:not(:disabled) {
      background: var(--danger-subtle);
      border-color: #ef4444;
      color: #ef4444;
    }

    .clear-btn:disabled { opacity: 0.4; cursor: not-allowed; }

    .theme-btn {
      background: transparent;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 10px;
      cursor: pointer;
      font-size: 1rem;
      transition: all 0.2s;
    }

    .theme-btn:hover { background: var(--surface-3); }

    /* ── Messages ─────────────────────────────────────── */
    .messages-area {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      scroll-behavior: smooth;
    }

    .messages-area::-webkit-scrollbar { width: 5px; }
    .messages-area::-webkit-scrollbar-track { background: transparent; }
    .messages-area::-webkit-scrollbar-thumb {
      background: var(--border);
      border-radius: 10px;
    }

    .messages-inner {
      display: flex;
      flex-direction: column;
      min-height: 100%;
      justify-content: flex-end;
    }

    /* ── Hint bar ─────────────────────────────────────── */
    .hint-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: rgba(99,102,241,0.1);
      border-top: 1px solid var(--border);
      font-size: 0.82rem;
      color: var(--text-muted);
      flex-shrink: 0;
    }

    .hint-bar code {
      background: var(--surface-3);
      padding: 1px 6px;
      border-radius: 4px;
      font-family: monospace;
      color: var(--accent);
    }

    .hint-close {
      margin-left: auto;
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      font-size: 0.75rem;
    }

    /* ── Input area ───────────────────────────────────── */
    .input-area {
      padding: 12px 16px 10px;
      background: var(--surface-2);
      border-top: 1px solid var(--border);
      flex-shrink: 0;
    }

    .input-wrapper {
      display: flex;
      gap: 10px;
      align-items: flex-end;
    }

    .message-input {
      flex: 1;
      background: var(--surface-1);
      border: 1.5px solid var(--border);
      color: var(--text-primary);
      border-radius: 14px;
      padding: 10px 16px;
      font-size: 0.94rem;
      font-family: var(--font-body);
      resize: none;
      max-height: 140px;
      line-height: 1.5;
      transition: border-color 0.2s;
      outline: none;
    }

    .message-input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
    }

    .message-input:disabled { opacity: 0.5; cursor: not-allowed; }

    .message-input::placeholder { color: var(--text-muted); opacity: 0.7; }

    .send-btn {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--accent);
      color: white;
      border: none;
      cursor: pointer;
      font-size: 1.1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.2s;
      box-shadow: 0 2px 8px rgba(99,102,241,0.4);
    }

    .send-btn:hover:not(:disabled) {
      background: var(--accent-hover);
      transform: scale(1.05);
    }

    .send-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    .spinner {
      display: inline-block;
      width: 18px;
      height: 18px;
      border: 2.5px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .char-count {
      font-size: 0.72rem;
      color: var(--text-muted);
      margin: 6px 0 0;
      text-align: right;
    }

    .char-count.near-limit { color: #f59e0b; }

    /* ── Responsive ───────────────────────────────────── */
    @media (max-width: 600px) {
      .messages-area { padding: 12px; }
      .input-area    { padding: 10px 12px; }
      .header-title  { font-size: 1rem; }
    }
  `],
})
export class ChatWindowComponent implements AfterViewChecked {
  @ViewChild('messagesArea') messagesArea!: ElementRef<HTMLElement>;
  @ViewChild('inputEl') inputEl!: ElementRef<HTMLTextAreaElement>;

  inputText = '';
  isDark = true;
  showHint = true;
  private shouldScroll = false;

  constructor(readonly chatService: ChatService) {
    // Scroll to bottom whenever messages change
    effect(() => {
      chatService.messages(); // subscribe to signal
      this.shouldScroll = true;
    });
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  async send(): Promise<void> {
    const text = this.inputText.trim();
    if (!text || this.chatService.isLoading()) return;
    this.inputText = '';
    this.resetTextarea();
    await this.chatService.sendMessage(text);
  }

  onEnterKey(event: KeyboardEvent): void {
    // Enter = send; Shift+Enter = new line
    if (!event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  clearChat(): void {
    this.chatService.clearChat();
  }

  toggleTheme(): void {
    this.isDark = !this.isDark;
    document.documentElement.setAttribute(
      'data-theme',
      this.isDark ? 'dark' : 'light'
    );
  }

  autoResize(): void {
    const el = this.inputEl?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }

  trackById(_index: number, msg: { id: string }): string {
    return msg.id;
  }

  private scrollToBottom(): void {
    const el = this.messagesArea?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }

  private resetTextarea(): void {
    const el = this.inputEl?.nativeElement;
    if (el) el.style.height = 'auto';
  }
}
