import { detectLanguage } from './language.js';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { analyzeRules } from './engine.js';
import { analyzeGrok } from './grok.js';

const app = express();
if (process.env.VERCEL === '1') app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: { directives: { scriptSrc: ["'self'", "'wasm-unsafe-eval'"] } } }), express.json({ limit: '128kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, grok: Boolean(process.env.XAI_API_KEY && process.env.XAI_MODEL) }));

const requestSchema = z.object({ text: z.string().refine(text => text.trim().length > 0).max(20000), consent: z.boolean().default(false) });

app.post('/api/analyze', rateLimit({ windowMs: 60000, limit: 20 }), async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a message of 1 to 20,000 characters.' });

  const { text, consent } = parsed.data;
  if (consent && process.env.XAI_API_KEY && process.env.XAI_MODEL) {
    try {
      return res.json({ language: detectLanguage(text), engine: 'Grok', findings: await analyzeGrok(text) });
    } catch (error) {
      console.error('Grok failed:', error.name);
    }
  }
  res.json({ language: detectLanguage(text), engine: 'Rule-based engine', findings: analyzeRules(text) });
});

// Keep parser errors consistent with the validation response.
app.use((error, _req, res, next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  next(error);
});

export default app;
