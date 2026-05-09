// ============================================================
// app/app.config.ts — Standalone application configuration
// ============================================================
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    // HttpClient is required by ApiService for all backend calls
    provideHttpClient(withInterceptorsFromDi()),
  ],
};
