import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import {
  extractYouTubeVideoId,
  getCanonicalYouTubeUrl,
} from './src/lib/youtube.ts';

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  apiKey?: string;
};

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface VerifiedUser {
  localId: string;
  email?: string;
  emailVerified?: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedUser | null> {
  if (!firebaseConfig.apiKey || !idToken) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as { users?: VerifiedUser[] };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return user;
  } catch {
    return null;
  }
}

interface YouTubeOEmbed {
  title?: string;
  author_name?: string;
}

async function fetchYouTubeOEmbed(canonicalUrl: string): Promise<YouTubeOEmbed> {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
    const resp = await fetch(endpoint, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return {};
    const data = (await resp.json()) as YouTubeOEmbed;
    return {
      title: typeof data.title === 'string' ? data.title.slice(0, 200) : undefined,
      author_name: typeof data.author_name === 'string' ? data.author_name.slice(0, 160) : undefined,
    };
  } catch {
    return {};
  }
}

function extractCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (
              ann.type === 'url_citation' &&
              typeof ann.url === 'string' &&
              /^https?:\/\//i.test(ann.url) &&
              !seen.has(ann.url)
            ) {
              seen.add(ann.url);
              sources.push({
                url: ann.url,
                title: typeof ann.title === 'string' ? ann.title : undefined,
              });
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 5);
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.post('/api/youtube/summarize', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verifiedUser = await verifyFirebaseIdToken(token);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Silakan masuk dengan akun Google terlebih dahulu.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi. Periksa GEMINI_API_KEY di panel Secrets.',
      });
      return;
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 500) {
      res.status(400).json({ error: 'Masukkan tautan YouTube yang valid.' });
      return;
    }

    const videoId = extractYouTubeVideoId(rawUrl);
    if (!videoId) {
      res.status(400).json({
        error: 'Tautan harus berupa URL video YouTube yang valid (misalnya youtube.com/watch?v=... atau youtu.be/...).',
      });
      return;
    }

    const canonicalUrl = getCanonicalYouTubeUrl(videoId);
    const titleHint = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 200) : '';
    const creatorHint = typeof req.body?.creator === 'string' ? req.body.creator.trim().slice(0, 160) : '';

    const oembed = await fetchYouTubeOEmbed(canonicalUrl);
    const knownTitle = oembed.title || titleHint;
    const knownChannel = oembed.author_name || creatorHint;

    const promptLines = [
      `Tolong buatkan ringkasan berbahasa Indonesia yang rapi, akurat, dan informatif untuk video YouTube berikut: ${canonicalUrl}`,
      knownTitle ? `Judul video yang terdeteksi: "${knownTitle}"` : '',
      knownChannel ? `Channel: "${knownChannel}"` : '',
      '',
      'Jika isi spesifik atau transkrip video tidak dapat diakses sepenuhnya, gunakan informasi publik yang terverifikasi tentang video tersebut dan nyatakan dengan jujur bila bagian tertentu didasarkan pada judul/topik publik.',
      'Format jawaban sebagai teks ringkas dan jelas (bukan tabel), terdiri dari:',
      '1) Satu paragraf ringkasan inti (3–4 kalimat).',
      '2) 3–5 poin utama menggunakan tanda strip (- ).',
      '3) Satu baris terakhir berformat: Kategori: <pilih satu dari: Esai Video, Sains & Teknologi, Sejarah, Sinematografi, Desain, Podcast, Produktivitas, Edukasi, Hiburan>.',
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptLines.join('\n'),
      system_instruction:
        'Kamu adalah kurator konten pribadi untuk jurnal Loka Warna. Tulis ringkasan dalam Bahasa Indonesia yang jernih, objektif, padat, dan bebas basa-basi. Jangan mengarang kutipan palsu atau detail yang tidak diketahui.',
      tools: [{ type: 'url_context' }, { type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Model AI tidak mengembalikan ringkasan untuk tautan ini. Coba lagi beberapa saat lagi.',
      });
      return;
    }

    // Extract optional JSON if model replied with JSON, otherwise use clean text
    const maybeJson = parseJsonObject(rawText);
    let summaryText = rawText;
    let suggestedCategory = '';

    if (maybeJson && typeof maybeJson.summary === 'string') {
      summaryText = maybeJson.summary.trim();
      if (typeof maybeJson.category === 'string') {
        suggestedCategory = maybeJson.category.trim().slice(0, 80);
      }
    } else {
      const catMatch = summaryText.match(/^Kategori:\s*(.+)$/im);
      if (catMatch) {
        suggestedCategory = catMatch[1].trim().replace(/\.$/, '').slice(0, 80);
        summaryText = summaryText.replace(/^Kategori:\s*.+$/im, '').trim();
      }
    }

    const sources = extractCitations(interaction as Parameters<typeof extractCitations>[0]);

    res.json({
      videoId,
      canonicalUrl,
      title: knownTitle || '',
      channelName: knownChannel || '',
      category: suggestedCategory || 'Esai Video',
      summary: summaryText.slice(0, 3900),
      sources,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('YouTube summarize error:', message);
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      res.status(502).json({
        error: 'Akses layanan AI tidak valid. Periksa GEMINI_API_KEY di panel Settings > Secrets.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Batas permintaan AI sementara tercapai. Silakan coba lagi sebentar lagi.',
      });
      return;
    }
    res.status(500).json({
      error: 'Gagal membuat ringkasan AI untuk video ini. Silakan coba lagi.',
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Loka Warna server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
