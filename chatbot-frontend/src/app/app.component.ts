// ============================================================
// app/app.component.ts — Root component
// ============================================================
import { Component } from '@angular/core';
import { ChatWindowComponent } from './components/chat-window/chat-window.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ChatWindowComponent],
  template: `<app-chat-window />`,
})
export class AppComponent {}
