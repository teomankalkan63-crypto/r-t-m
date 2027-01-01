import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { WeeklyReviewRequestPayload } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.resolve(__dirname, 'dist');
const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
const isProd =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start' ||
  (hasDist && process.env.DISABLE_HMR !== 'true' && process.env.NODE_ENV !== 'development');
const PORT = Number(process.env.PORT) || 3000;

function loadFirebaseProjectId(): string | undefined {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
      return parsed.projectId;
    }
  } catch {
    // ignore read error
  }
  return undefined;
}

const projectId = loadFirebaseProjectId();
const adminApp = projectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId })
  : undefined;

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

interface AuthenticatedRequest extends Request {
  uid?: string;
}

async function verifyFirebaseToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!adminApp) {
    res.status(503).json({ error: 'Kimlik doğrulama yapılandırması bulunamadı.' });
    return;
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bu işlem için giriş yapmanız gerekiyor.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Geçersiz oturum belirteci.' });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (decoded.firebase?.sign_in_provider === 'anonymous') {
      res.status(403).json({ error: 'Bu işlem için Google hesabıyla giriş yapmanız gerekiyor.' });
      return;
    }
    req.uid = decoded.uid;
    next();
  } catch (err) {
    console.error('Token doğrulama hatası:', err instanceof Error ? err.message : String(err));
    res.status(401).json({ error: 'Oturum süreniz dolmuş olabilir. Lütfen yeniden giriş yapın.' });
  }
}

function validateReviewRequestBody(body: unknown): { ok: true; data: WeeklyReviewRequestPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Geçersiz istek gövdesi.' };
  }
  const b = body as Record<string, unknown>;
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;

  if (typeof b.weekStart !== 'string' || !dateRe.test(b.weekStart)) {
    return { ok: false, error: 'Geçersiz hafta başlangıç tarihi.' };
  }
  if (typeof b.weekEnd !== 'string' || !dateRe.test(b.weekEnd)) {
    return { ok: false, error: 'Geçersiz hafta bitiş tarihi.' };
  }
  if (!Array.isArray(b.habits) || b.habits.length === 0) {
    return { ok: false, error: 'Değerlendirme oluşturmak için en az bir aktif alışkanlık gerekiyor.' };
  }

  const period =
    b.period === 'daily' || b.period === 'yearly' ? b.period : 'weekly';
  const language =
    typeof b.language === 'string' &&
    ['tr', 'en', 'es', 'fr', 'de', 'pt', 'ru', 'ar', 'zh', 'ja', 'hi'].includes(b.language)
      ? (b.language as WeeklyReviewRequestPayload['language'])
      : 'tr';

  const habits = b.habits.slice(0, 40).map((item) => {
    const h = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      title: String(h.title ?? '').slice(0, 80),
      category: String(h.category ?? 'Kisisel') as WeeklyReviewRequestPayload['habits'][number]['category'],
      trackingType: (h.trackingType === 'numeric' ? 'numeric' : 'boolean') as 'boolean' | 'numeric',
      targetValue: Number(h.targetValue) || 1,
      unit: String(h.unit ?? '').slice(0, 24),
      scheduledDays: Math.max(0, Math.min(366, Number(h.scheduledDays) || 0)),
      completedDays: Math.max(0, Math.min(366, Number(h.completedDays) || 0)),
      averageRatio: Math.max(0, Math.min(100, Number(h.averageRatio) || 0)),
      currentStreak: Math.max(0, Math.min(3650, Number(h.currentStreak) || 0)),
      totalValueLogged: Math.max(0, Math.min(100000000, Number(h.totalValueLogged) || 0)),
    };
  });

  const dailyRates = Array.isArray(b.dailyRates)
    ? b.dailyRates.slice(0, 7).map((item) => {
        const d = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          date: String(d.date ?? '').slice(0, 10),
          dayLabel: String(d.dayLabel ?? '').slice(0, 10),
          rate: Math.max(0, Math.min(100, Number(d.rate) || 0)),
          completed: Math.max(0, Math.min(100, Number(d.completed) || 0)),
          scheduled: Math.max(0, Math.min(100, Number(d.scheduled) || 0)),
        };
      })
    : [];

  return {
    ok: true,
    data: {
      period,
      language,
      weekStart: b.weekStart,
      weekEnd: b.weekEnd,
      completionRate: Math.max(0, Math.min(100, Number(b.completionRate) || 0)),
      totalScheduled: Math.max(0, Math.min(20000, Number(b.totalScheduled) || 0)),
      totalCompleted: Math.max(0, Math.min(20000, Number(b.totalCompleted) || 0)),
      reflectionNote: typeof b.reflectionNote === 'string' ? b.reflectionNote.slice(0, 1200) : '',
      habits,
      dailyRates,
    },
  };
}

const WEEKLY_REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Haftayı özetleyen kısa, zarif, editoryal bir Türkçe başlık (en fazla 10 kelime).',
    },
    summary: {
      type: 'string',
      description: 'Sakin, gerçekçi ve yargılamayan 2-3 cümlelik Türkçe haftalık değerlendirme özeti.',
    },
    wins: {
      type: 'array',
      items: { type: 'string' },
      description: 'Somut verilere dayanan 2-3 güçlü yön ve başarı maddesi (her biri tek cümle).',
    },
    frictionPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Aksayan günler veya düşük oranlı alışkanlıklara dair 1-3 nazik gözlem (her biri tek cümle).',
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Kısa öneri başlığı (en fazla 6 kelime).',
          },
          rationale: {
            type: 'string',
            description: 'Önerinin neden işe yarayacağını açıklayan somut 1-2 cümle.',
          },
          suggestedHabit: {
            type: 'object',
            description: 'İsteğe bağlı olarak kullanıcının tek tıkla ekleyebileceği tamamlayıcı küçük alışkanlık.',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              category: {
                type: 'string',
                enum: ['Saglik', 'Zihin', 'Uretkenlik', 'Iliski', 'Kisisel'],
              },
              timeOfDay: {
                type: 'string',
                enum: ['morning', 'afternoon', 'evening', 'anytime'],
              },
              trackingType: {
                type: 'string',
                enum: ['boolean', 'numeric'],
              },
              targetValue: { type: 'number' },
              stepValue: { type: 'number' },
              unit: { type: 'string' },
              frequencyDays: {
                type: 'array',
                items: { type: 'integer' },
              },
            },
            required: ['title', 'category', 'timeOfDay', 'trackingType', 'targetValue', 'stepValue', 'unit', 'frequencyDays'],
          },
        },
        required: ['title', 'rationale'],
      },
      description: 'Önümüzdeki hafta için tam 3 uygulanabilir öneri. En az 1 tanesinde küçük, gerçekçi bir suggestedHabit ekle.',
    },
  },
  required: ['headline', 'summary', 'wins', 'frictionPoints', 'recommendations'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const musicCache = new Map<string, { data: Record<string, string | null>; expiresAt: number }>();

  app.get('/api/music/preview', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery || rawQuery.length > 140) {
      res.status(400).json({ error: 'Geçerli bir şarkı araması gerekli.' });
      return;
    }

    const cacheKey = rawQuery.toLowerCase();
    const cached = musicCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.data);
      return;
    }

    try {
      const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(rawQuery)}&entity=song&limit=5&country=TR`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const upstream = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.status(502).json({ error: 'Müzik önizlemesi alınamadı.' });
        return;
      }

      const json = (await upstream.json()) as {
        results?: {
          previewUrl?: string;
          artworkUrl100?: string;
          trackViewUrl?: string;
          trackName?: string;
          artistName?: string;
        }[];
      };

      const match = (json.results ?? []).find(
        (r) => typeof r.previewUrl === 'string' && r.previewUrl.startsWith('https://')
      );

      const data = {
        previewUrl: match?.previewUrl ?? null,
        artworkUrl:
          typeof match?.artworkUrl100 === 'string' && match.artworkUrl100.startsWith('https://')
            ? match.artworkUrl100
            : null,
        trackName: match?.trackName ?? null,
        artistName: match?.artistName ?? null,
      };

      musicCache.set(cacheKey, { data, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Müzik servisine bağlanılamadı.' });
    }
  });

  app.post('/api/ai/weekly-review', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Yapay zeka servisi şu anda yapılandırılmamış. Lütfen GEMINI_API_KEY ayarını kontrol edin.',
      });
      return;
    }

    const validation = validateReviewRequestBody(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const stats = validation.data;
    const periodLabel =
      stats.period === 'daily'
        ? 'günlük'
        : stats.period === 'yearly'
        ? 'yıllık'
        : 'haftalık';
    const habitLines = stats.habits
      .map((h) => {
        const targetInfo =
          h.trackingType === 'numeric'
            ? ` (sayısal hedef: günlük ${h.targetValue} ${h.unit}, bu dönem toplam kaydedilen: ${h.totalValueLogged} ${h.unit})`
            : ' (onay kutusu)';
        return `- ${h.title} [${h.category}]${targetInfo}: ${h.completedDays}/${h.scheduledDays} gün tamamlandı, ortalama oran %${h.averageRatio}, aktif seri ${h.currentStreak} gün`;
      })
      .join('\n');

    const dayLines = stats.dailyRates
      .map((d) => `${d.dayLabel} (${d.date}): %${d.rate} (${d.completed}/${d.scheduled})`)
      .join('\n');

    const prompt = [
      `Dönem türü: ${periodLabel} (${stats.weekStart} — ${stats.weekEnd})`,
      `Yanıt dili kodu: ${stats.language ?? 'tr'}`,
      `Genel tamamlama oranı: %${stats.completionRate} (${stats.totalCompleted}/${stats.totalScheduled})`,
      dayLines ? '\nGünlük dağılım:\n' + dayLines : '',
      '',
      'Alışkanlık bazlı veriler:',
      habitLines,
      '',
      stats.reflectionNote
        ? `Kullanıcının ajanda notu:\n"${stats.reflectionNote}"`
        : 'Kullanıcı bu dönem ek bir ajanda notu yazmadı.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `Sen Ritim adlı sakin, defter estetiğine sahip bir alışkanlık ajandasının ${periodLabel} değerlendirme editörüsün. Yanıtını mutlaka "${stats.language ?? 'tr'}" dil kodunda yaz. Verilere sadık kalarak sıcak, gerçekçi, abartısız ve uygulanabilir bir değerlendirme üret. Klişe sloganlar veya ünlem yağmuru kullanma. Başlık, özet, güçlü yönler, aksayan noktalar ve 3 somut öneri ver.`,
        input: prompt,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WEEKLY_REVIEW_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Yapay zekadan boş bir yanıt alındı. Lütfen tekrar deneyin.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Gemini weekly review hatası:', message);
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'API kullanım kotasına ulaşıldı. Lütfen biraz sonra tekrar deneyin veya Settings > Secrets panelinden faturalandırmalı bir anahtar seçin.',
        });
        return;
      }
      if (message.includes('403') || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Gemini API anahtarı geçersiz veya yetkisiz. Lütfen Settings > Secrets panelini kontrol edin.',
        });
        return;
      }
      res.status(500).json({
        error: 'Haftalık değerlendirme şu anda oluşturulamadı. Lütfen tekrar deneyin.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ritim sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatma hatası:', err);
  process.exit(1);
});
