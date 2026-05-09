// ============================================================
// index.ts — Express application entry point
// ============================================================
import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.routes';
import { ApiErrorResponse } from './types';

// ── Environment validation ────────────────────────────────────
if (!process.env.HF_API_TOKEN) {
  console.error(
    '[Startup] ERROR: HF_API_TOKEN is not set in .env — the server cannot make Hugging Face API calls.'
  );
  process.exit(1); // Fail fast — no point running without a token
}

const app = express();
const PORT = parseInt(process.env.PORT ?? '3000', 10);

// ── CORS configuration ────────────────────────────────────────
// Only the Angular dev server (localhost:4200) or production domain
// should be allowed to call this API.
const allowedOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:4200';

app.use(
  cors({
    origin: allowedOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  })
);

// ── Body parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));

// ── Request logging (simple) ──────────────────────────────────
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api', apiRoutes);

// ── 404 handler ───────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  const errorResponse: ApiErrorResponse = {
    success: false,
    error: 'Not Found',
    details: 'The requested endpoint does not exist.',
  };
  res.status(404).json(errorResponse);
});

// ── Global error handler ──────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[GlobalError]', err);
  const errorResponse: ApiErrorResponse = {
    success: false,
    error: 'Internal Server Error',
    details: err.message,
  };
  res.status(500).json(errorResponse);
});

// ── Start server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] CORS allowed for: ${allowedOrigin}`);
  console.log(`[Server] HF token loaded: ${process.env.HF_API_TOKEN ? 'YES ✓' : 'NO ✗'}`);
});
