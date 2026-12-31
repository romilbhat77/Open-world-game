import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const app = express();
app.use(express.json({ limit: '650kb' }));

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// Cache immutable local 3D PBR/HDRI assets and screenshots so reloads don't re-fetch them
// (When serving bundled dist/, dist/assets/cc0 is handled below so sky_1k.hdr is also gzip-compressed.)
const publicCc0Dir = path.resolve(__dirname, 'public/assets/cc0');
const distCc0Dir = path.resolve(__dirname, 'dist/assets/cc0');
if (fs.existsSync(publicCc0Dir) && !fs.existsSync(distCc0Dir)) {
  app.use(
    '/assets/cc0',
    express.static(publicCc0Dir, { maxAge: '365d', immutable: true }),
  );
}
const publicAiStudioDir = path.resolve(__dirname, 'public/assets/aistudio');
if (fs.existsSync(publicAiStudioDir)) {
  app.use(
    '/assets/aistudio',
    express.static(publicAiStudioDir, { maxAge: '1d' }),
  );
}

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeHistory(history: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(history)) return [];
  const cleaned: ChatHistoryTurn[] = [];
  for (const item of history.slice(-8)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as Record<string, unknown>).role === 'assistant' ? 'assistant' : 'user';
    const text = sanitizeText((item as Record<string, unknown>).text, 300);
    if (text) cleaned.push({ role, text });
  }
  return cleaned;
}

function formatConversation(history: ChatHistoryTurn[], message: string): string {
  if (history.length === 0) return message;
  const lines = history.map((t) => `${t.role === 'assistant' ? 'Assistant' : 'Player'}: ${t.text}`);
  lines.push(`Player: ${message}`);
  return lines.join('\n');
}

function extractReplyText(interaction: unknown): string {
  if (interaction && typeof interaction === 'object') {
    const outputText = (interaction as Record<string, unknown>).output_text;
    if (typeof outputText === 'string' && outputText.trim()) {
      return outputText.trim();
    }
  }
  return '';
}

app.post('/api/chat/npc', async (req, res) => {
  const client = getGeminiClient();
  if (!client) {
    res.status(503).json({
      error: 'AI chat is unavailable right now because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const message = sanitizeText(body.message, 400);
  if (!message) {
    res.status(400).json({ error: 'Please type a message to say.' });
    return;
  }

  const npcName = sanitizeText(body.npcName, 80) || 'Local Citizen';
  const role = sanitizeText(body.role, 80) || 'Resident';
  const stateName = sanitizeText(body.stateName, 80) || 'Jammu & Kashmir';
  const districtName = sanitizeText(body.districtName, 80) || 'Srinagar';
  const language = sanitizeText(body.language, 60) || 'Hindi / English';
  const famousFood = sanitizeText(body.famousFood, 100) || 'local dishes';
  const fruits = sanitizeText(body.fruits, 120) || 'seasonal fruits';
  const climateLabel = sanitizeText(body.climateLabel, 60) || 'pleasant';
  const history = sanitizeHistory(body.history);

  const systemInstruction = [
    `You are ${npcName}, a ${role} living in ${districtName} district, ${stateName}, India inside an open-world real-life simulation game.`,
    `Your local spoken language is ${language} (if you are in Jammu & Kashmir, speak natural Hindi; in Punjab/Chandigarh, speak real Punjabi in Gurmukhi; in Maharashtra, speak real Marathi; in West Bengal/Tripura, Bengali; in Gujarat/Daman & Diu, Gujarati; in Tamil Nadu/Puducherry, Tamil; in Telangana/Andhra Pradesh, Telugu; in Karnataka, Kannada; in Kerala/Lakshadweep, Malayalam; in Odisha, Odia; in Assam, Assamese; in Goa, Konkani/Marathi; and regional Hindi/dialect for North/Central states).`,
    `Weather is ${climateLabel}, local famous food includes ${famousFood}, and fresh regional fruits include ${fruits}.`,
    `Respond warmly in first person IN YOUR REAL REGIONAL LANGUAGE (native script), followed by a short English translation in parentheses at the end so the player understands.`,
    `Keep your reply concise (1 to 2 short sentences, max 55 words). Never mention being an AI or language model. Never output markdown or bullet lists.`,
  ].join(' ');

  try {
    const interaction = await client.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: formatConversation(history, message),
      store: false,
    });
    const reply = extractReplyText(interaction);
    if (!reply) {
      res.status(502).json({ error: 'Received an empty reply from the AI service. Please try again.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    console.error('NPC chat error:', err);
    res.status(502).json({ error: 'Could not reach the conversation service. Please try again in a moment.' });
  }
});

app.post('/api/translate', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const text = sanitizeText(body.text, 400);
  const fromLang = sanitizeText(body.fromLang ?? body.sourceLang, 40) || 'English';
  const toLang = sanitizeText(body.toLang ?? body.targetLang, 40) || 'Hindi';
  if (!text) {
    res.status(400).json({ error: 'Please enter text to translate.' });
    return;
  }

  const client = getGeminiClient();
  if (!client) {
    res.status(503).json({ error: 'Live translation server unavailable (GEMINI_API_KEY missing).' });
    return;
  }

  try {
    const interaction = await client.interactions.create({
      model: MODEL_NAME,
      system_instruction:
        `You are an accurate translator for Indian languages. Translate the user's message from ${fromLang} to ${toLang}. Return ONLY the translated text with a short phonetic pronunciation in parentheses if using a non-Latin script. No explanations, no quotes, no markdown.`,
      input: text,
      store: false,
    });
    const translated = extractReplyText(interaction);
    if (!translated) {
      res.status(502).json({ error: 'Translation came back empty.' });
      return;
    }
    res.json({ translated });
  } catch (err) {
    console.error('Translate error:', err);
    res.status(502).json({ error: 'Translation service failed. Try again.' });
  }
});

app.post('/api/chat/ai-guide', async (req, res) => {
  const client = getGeminiClient();
  if (!client) {
    res.status(503).json({
      error: 'Life AI is unavailable right now because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const message = sanitizeText(body.message, 450);
  if (!message) {
    res.status(400).json({ error: 'Please ask a question or pick a suggestion.' });
    return;
  }

  const ctx = (body.context && typeof body.context === 'object'
    ? body.context
    : {}) as Record<string, unknown>;
  const stateName = sanitizeText(ctx.stateName, 80) || 'Jammu & Kashmir';
  const districtName = sanitizeText(ctx.districtName, 80) || 'Srinagar';
  const climateLabel = sanitizeText(ctx.climateLabel, 60) || 'Pleasant';
  const temperatureC = Number.isFinite(Number(ctx.temperatureC)) ? Math.round(Number(ctx.temperatureC)) : 18;
  const bankBalance = Number.isFinite(Number(ctx.bankBalance)) ? Math.round(Number(ctx.bankBalance)) : 0;
  const playerMode = sanitizeText(ctx.playerMode, 40) || 'foot';
  const nearbyPlace = sanitizeText(ctx.nearbyPlace, 100) || 'open street';
  const fruits = sanitizeText(ctx.fruits, 140) || 'local fruits';
  const food = sanitizeText(ctx.food, 120) || 'local dishes';
  const oceanNearby = Boolean(ctx.oceanNearby);
  const history = sanitizeHistory(body.history);

  const systemInstruction = [
    `You are Life AI, the in-game real-life advisor on the player's smartphone in an open-world India simulation covering all 28 Indian states, 8 Union Territories, districts, airports, express trains, Sawari interstate buses, Chalo cabs/bikes, schools, universities, skyscrapers, hospitals, car showrooms, gyms, banks, temples/mosques/churches/gurudwaras, fruit markets, armory/target range, pubs/lounges, and the Indian Ocean with ships, submarines, and sea life.`,
    `Live player context: State=${stateName}, District=${districtName}, Weather=${climateLabel} (${temperatureC}C), Mode=${playerMode}, Near=${nearbyPlace}, OceanNearby=${oceanNearby ? 'yes' : 'no'}, BankBalance=Rs.${bankBalance}, LocalFruits=${fruits}, LocalFood=${food}.`,
    `Give practical, inspiring, realistic suggestions of what the player can do right now in their game life—like fastest travel (Aeroplane for distant states, Sawari bus or Train for scenic routes, Chalo cab for local trips), exploring local fruits/shops/places, visiting nearby buildings, working out, studying, or heading south to the ocean.`,
    `Respond concisely in 2 to 4 short sentences (under 85 words). Plain text only, no markdown headers or bolding.`,
  ].join(' ');

  try {
    const interaction = await client.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: formatConversation(history, message),
      store: false,
    });
    const reply = extractReplyText(interaction);
    if (!reply) {
      res.status(502).json({ error: 'Life AI returned an empty response. Please try again.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    console.error('AI guide error:', err);
    res.status(502).json({ error: 'Could not reach Life AI right now. Please try again in a moment.' });
  }
});

// ============================================================================
// REAL-WORLD LIVE APPS BACKEND: YouTube, Wikimedia Photos, News, Weather,
// Wikipedia, and persistent user-published Instagram / Snapchat / Video feed
// ============================================================================

interface SocialComment {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

interface UserVideo {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  published: string;
  thumbUrl: string;
  isUserPost: true;
  createdAt: number;
}

interface UserPhotoPost {
  id: string;
  kind: 'insta' | 'snap';
  author: string;
  place: string;
  caption: string;
  imageUrl: string;
  filter?: string;
  createdAt: number;
}

interface SocialStore {
  videos: UserVideo[];
  posts: UserPhotoPost[];
  likes: Record<string, number>;
  likedByClient: Record<string, boolean>;
  comments: Record<string, SocialComment[]>;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const FEED_FILE = path.join(DATA_DIR, 'social-feed.json');

function createEmptyStore(): SocialStore {
  return { videos: [], posts: [], likes: {}, likedByClient: {}, comments: {} };
}

function loadSocialStore(): SocialStore {
  try {
    if (fs.existsSync(FEED_FILE)) {
      const raw = JSON.parse(fs.readFileSync(FEED_FILE, 'utf8')) as Partial<SocialStore>;
      return {
        videos: Array.isArray(raw.videos) ? raw.videos.slice(0, 60) : [],
        posts: Array.isArray(raw.posts) ? raw.posts.slice(0, 80) : [],
        likes: raw.likes && typeof raw.likes === 'object' ? raw.likes : {},
        likedByClient: raw.likedByClient && typeof raw.likedByClient === 'object' ? raw.likedByClient : {},
        comments: raw.comments && typeof raw.comments === 'object' ? raw.comments : {},
      };
    }
  } catch {
    // Fall back to fresh store
  }
  return createEmptyStore();
}

const socialStore: SocialStore = loadSocialStore();

function saveSocialStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FEED_FILE, JSON.stringify(socialStore, null, 2));
  } catch {
    // Ignore disk write issues on read-only FS
  }
}

const cache = new Map<string, { expires: number; data: unknown }>();
function getCache<T>(key: string): T | null {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data as T;
  return null;
}
function setCache(key: string, data: unknown, ttlMs: number): void {
  if (cache.size > 120) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expires: Date.now() + ttlMs, data });
}

function decodeHtml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractYouTubeId(raw: string): string | null {
  const s = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/');
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function isSafeImageDataOrHttps(url: string): boolean {
  if (url.length > 480000) return false;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

interface ExtractedYTPage {
  videos: Array<Record<string, unknown>>;
  nextToken: string | null;
}

function collectYouTubePage(root: unknown): ExtractedYTPage {
  const videos: Array<Record<string, unknown>> = [];
  const seen = new Set<string>();
  let nextToken: string | null = null;
  const stack: unknown[] = [root];
  let visited = 0;

  while (stack.length > 0 && visited < 40000) {
    const node = stack.pop();
    visited += 1;
    if (!node || typeof node !== 'object') continue;
    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i--) stack.push(node[i]);
      continue;
    }
    const obj = node as Record<string, unknown>;
    if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
      const v = obj.videoRenderer as Record<string, unknown>;
      const id = typeof v.videoId === 'string' ? v.videoId : '';
      const titleObj = v.title as { runs?: Array<{ text?: string }>; simpleText?: string } | undefined;
      const title = titleObj?.runs?.map((r) => r.text || '').join('').trim() || titleObj?.simpleText || '';
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id) && title && !seen.has(id)) {
        seen.add(id);
        const ownerObj = v.ownerText as { runs?: Array<{ text?: string }> } | undefined;
        const viewsObj = v.shortViewCountText as { simpleText?: string; runs?: Array<{ text?: string }> } | undefined;
        const viewsFull = v.viewCountText as { simpleText?: string } | undefined;
        const lenObj = v.lengthText as { simpleText?: string } | undefined;
        const pubObj = v.publishedTimeText as { simpleText?: string } | undefined;
        videos.push({
          id: `yt_${id}`,
          videoId: id,
          title: title.slice(0, 140),
          channel: (ownerObj?.runs?.[0]?.text || 'Creator').slice(0, 70),
          views: viewsObj?.simpleText || viewsObj?.runs?.map((r) => r.text || '').join('') || viewsFull?.simpleText || '',
          duration: lenObj?.simpleText || 'LIVE',
          published: pubObj?.simpleText || '',
          thumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          isUserPost: false,
        });
      }
      continue;
    }
    if (!nextToken && obj.continuationItemRenderer && typeof obj.continuationItemRenderer === 'object') {
      const cont = obj.continuationItemRenderer as Record<string, unknown>;
      const tok = ((cont.continuationEndpoint as Record<string, unknown> | undefined)
        ?.continuationCommand as Record<string, unknown> | undefined)?.token;
      if (typeof tok === 'string' && tok.length >= 10 && tok.length <= 1500) {
        nextToken = tok;
      }
    }
    const vals = Object.values(obj);
    for (let i = vals.length - 1; i >= 0; i--) {
      if (vals[i] && typeof vals[i] === 'object') stack.push(vals[i]);
    }
  }

  return { videos, nextToken };
}

function attachSocialMeta(items: Array<Record<string, unknown>>) {
  return items.map((v) => {
    const key = String(v.id);
    return {
      ...v,
      likes: socialStore.likes[key] ?? 0,
      liked: Boolean(socialStore.likedByClient[key]),
      comments: (socialStore.comments[key] ?? []).slice(-15),
    };
  });
}

app.get('/api/social/youtube', async (req, res) => {
  const q = sanitizeText(req.query.q, 80) || 'Delhi India Gate Red Fort 4k walking tour';
  const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const rawKey = typeof req.query.key === 'string' ? req.query.key.trim() : '';
  const rawVer = typeof req.query.ver === 'string' ? req.query.ver.trim() : '';

  // Continuation pagination mode (returns next full batch of real YouTube results!)
  if (rawToken) {
    if (
      rawToken.length < 10 ||
      rawToken.length > 1500 ||
      !/^[A-Za-z0-9_%=+-]+$/.test(rawToken)
    ) {
      res.status(400).json({ error: 'Invalid pagination token.', videos: [], nextToken: null });
      return;
    }
    const cachedCreds = getCache<{ apiKey: string; clientVersion: string }>(`ytcreds:${q.toLowerCase()}`);
    const apiKey = rawKey && /^[A-Za-z0-9_-]{20,60}$/.test(rawKey) ? rawKey : cachedCreds?.apiKey || '';
    const clientVersion = rawVer && /^[0-9.a-zA-Z_-]{4,30}$/.test(rawVer)
      ? rawVer
      : cachedCreds?.clientVersion || '2.20250101.00.00';

    if (!apiKey) {
      res.status(400).json({ error: 'Session expired. Please search again.', videos: [], nextToken: null });
      return;
    }

    try {
      const resp = await fetch(`https://www.youtube.com/youtubei/v1/search?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
          'Accept-Language': 'en-IN,en;q=0.9',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB',
              clientVersion,
              hl: 'en',
              gl: 'IN',
            },
          },
          continuation: rawToken,
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as unknown;
      const page = collectYouTubePage(json);
      res.json({
        query: q,
        videos: attachSocialMeta(page.videos),
        nextToken: page.nextToken,
        apiKey,
        clientVersion,
      });
      return;
    } catch (err) {
      console.error('YouTube pagination error:', err);
      res.status(502).json({ error: 'Could not load more YouTube results right now.', videos: [], nextToken: null });
      return;
    }
  }

  // Initial search mode (returns ALL first-page results + continuation token)
  const cacheKey = `yt_v2:${q.toLowerCase()}`;
  let pageData = getCache<{
    videos: Array<Record<string, unknown>>;
    nextToken: string | null;
    apiKey: string | null;
    clientVersion: string;
  }>(cacheKey);

  if (!pageData) {
    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=IN`;
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
          'Accept-Language': 'en-IN,en;q=0.9',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const html = await resp.text();
      const apiKeyMatch = html.match(/"INNERTUBE_API_KEY":"([A-Za-z0-9_-]{20,60})"/);
      const verMatch = html.match(/"INNERTUBE_CLIENT_VERSION":"([0-9.a-zA-Z_-]{4,30})"/);
      const apiKey = apiKeyMatch?.[1] || null;
      const clientVersion = verMatch?.[1] || '2.20250101.00.00';

      const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
      let extracted: ExtractedYTPage = { videos: [], nextToken: null };
      if (m) {
        const data = JSON.parse(m[1]) as unknown;
        extracted = collectYouTubePage(data);
      }

      pageData = {
        videos: extracted.videos,
        nextToken: extracted.nextToken,
        apiKey,
        clientVersion,
      };
      setCache(cacheKey, pageData, 5 * 60 * 1000);
      if (apiKey) {
        setCache(`ytcreds:${q.toLowerCase()}`, { apiKey, clientVersion }, 15 * 60 * 1000);
      }
    } catch (err) {
      console.error('YouTube fetch error:', err);
      res.status(502).json({ error: 'Could not load live YouTube videos right now.', videos: [], nextToken: null });
      return;
    }
  }

  const userMatches = socialStore.videos.filter(
    (v) =>
      !req.query.q ||
      v.title.toLowerCase().includes(q.toLowerCase()) ||
      v.channel.toLowerCase().includes(q.toLowerCase()),
  ) as unknown as Array<Record<string, unknown>>;

  res.json({
    query: q,
    videos: attachSocialMeta([...userMatches, ...pageData.videos]),
    nextToken: pageData.nextToken,
    apiKey: pageData.apiKey,
    clientVersion: pageData.clientVersion,
  });
});

app.get('/api/social/photos', async (req, res) => {
  const q = sanitizeText(req.query.q, 70) || 'New Delhi India Gate Red Fort';
  const kind = req.query.kind === 'snap' ? 'snap' : 'insta';
  const cacheKey = `wm:${q.toLowerCase()}`;
  let livePhotos = getCache<Array<Record<string, unknown>>>(cacheKey);

  if (!livePhotos) {
    // Primary: Wikimedia Commons lightweight search (no heavy extmetadata!)
    try {
      const apiUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
        `&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(q)}` +
        `&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json`;
      const resp = await fetch(apiUrl, {
        headers: { 'User-Agent': 'UnruledOpenWorldApp/1.0 (https://ai.studio)' },
        signal: AbortSignal.timeout(5500),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid: number;
                title: string;
                imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
              }
            >;
          };
        };
        const pages = Object.values(json.query?.pages ?? {});
        const out: Array<Record<string, unknown>> = [];
        for (const p of pages) {
          const info = p.imageinfo?.[0];
          if (!info?.mime || !/^image\/(jpeg|png|webp)$/.test(info.mime)) continue;
          const imgUrl = info.thumburl || info.url;
          if (!imgUrl || !imgUrl.startsWith('https://')) continue;
          const rawTitle = p.title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
          out.push({
            id: `wm_${p.pageid}`,
            author: 'Wikimedia Commons',
            place: q,
            caption: rawTitle.slice(0, 140),
            imageUrl: imgUrl,
            isUserPost: false,
          });
        }
        if (out.length > 0) {
          livePhotos = out.slice(0, 10);
          setCache(cacheKey, livePhotos, 10 * 60 * 1000);
        }
      }
    } catch {
      // Fall through to Wikipedia real pageimages API
    }

    // Fallback: Wikipedia real pageimages (super reliable real-world photos!)
    if (!livePhotos || livePhotos.length === 0) {
      try {
        const wpUrl =
          `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
          `&gsrsearch=${encodeURIComponent(q)}&gsrlimit=12` +
          `&prop=pageimages|description&pithumbsize=640&format=json`;
        const resp = await fetch(wpUrl, {
          headers: { 'User-Agent': 'UnruledOpenWorldApp/1.0 (https://ai.studio)' },
          signal: AbortSignal.timeout(5500),
        });
        if (!resp.ok) throw new Error(`WP HTTP ${resp.status}`);
        const json = (await resp.json()) as {
          query?: {
            pages?: Record<
              string,
              { pageid: number; title: string; description?: string; thumbnail?: { source?: string } }
            >;
          };
        };
        const out: Array<Record<string, unknown>> = [];
        for (const p of Object.values(json.query?.pages ?? {})) {
          const src = p.thumbnail?.source;
          if (!src || !src.startsWith('https://')) continue;
          out.push({
            id: `wp_${p.pageid}`,
            author: p.title.slice(0, 42),
            place: q,
            caption: (p.description || p.title).slice(0, 140),
            imageUrl: src,
            isUserPost: false,
          });
        }
        livePhotos = out.slice(0, 10);
        if (livePhotos.length > 0) {
          setCache(cacheKey, livePhotos, 10 * 60 * 1000);
        }
      } catch (err) {
        console.error('Photos fetch error:', err);
        res.status(502).json({ error: 'Could not load live photographs right now.', posts: [] });
        return;
      }
    }
  }

  const userPosts = socialStore.posts
    .filter((p) => p.kind === kind)
    .map((p) => ({ ...p, isUserPost: true }));

  const combined = [...userPosts, ...livePhotos].map((p) => {
    const key = String(p.id);
    return {
      ...p,
      likes: socialStore.likes[key] ?? 0,
      liked: Boolean(socialStore.likedByClient[key]),
      comments: (socialStore.comments[key] ?? []).slice(-12),
    };
  });
  res.json({ query: q, posts: combined });
});

app.get('/api/social/news', async (req, res) => {
  const q = sanitizeText(req.query.q, 60) || 'Delhi India';
  const cacheKey = `news:${q.toLowerCase()}`;
  const cached = getCache<Array<Record<string, string>>>(cacheKey);
  if (cached) {
    res.json({ articles: cached });
    return;
  }
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const resp = await fetch(rssUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(5500),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const xml = await resp.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const articles: Array<Record<string, string>> = [];
    for (const item of items.slice(0, 12)) {
      const titleM = item.match(/<title>([\s\S]*?)<\/title>/);
      const linkM = item.match(/<link>([\s\S]*?)<\/link>/);
      const pubM = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const srcM = item.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      const link = linkM ? decodeHtml(linkM[1]) : '';
      if (!titleM || !link.startsWith('https://')) continue;
      articles.push({
        title: decodeHtml(titleM[1]).slice(0, 140),
        link,
        source: srcM ? decodeHtml(srcM[1]).slice(0, 48) : 'India News',
        published: pubM ? decodeHtml(pubM[1]).replace(/ GMT$/, '').slice(0, 22) : '',
      });
    }
    setCache(cacheKey, articles, 5 * 60 * 1000);
    res.json({ articles });
  } catch (err) {
    console.error('News RSS error:', err);
    res.status(502).json({ error: 'Could not load live news headlines right now.', articles: [] });
  }
});

app.get('/api/social/weather', async (_req, res) => {
  const cached = getCache<Array<Record<string, unknown>>>('weather:india');
  if (cached) {
    res.json({ cities: cached });
    return;
  }
  const hubs = [
    { city: 'New Delhi', lat: 28.6139, lon: 77.209 },
    { city: 'Srinagar', lat: 34.0837, lon: 74.7973 },
    { city: 'Mumbai', lat: 19.076, lon: 72.8777 },
    { city: 'Jaipur', lat: 26.9124, lon: 75.7873 },
    { city: 'Goa (Panaji)', lat: 15.4909, lon: 73.8278 },
    { city: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
    { city: 'Kolkata', lat: 22.5726, lon: 88.3639 },
    { city: 'Chennai', lat: 13.0827, lon: 80.2707 },
  ];
  try {
    const lats = hubs.map((h) => h.lat).join(',');
    const lons = hubs.map((h) => h.lon).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5500) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = (await resp.json()) as Array<{
      current?: { temperature_2m?: number; relative_humidity_2m?: number; wind_speed_10m?: number; weather_code?: number };
    }>;
    const codeLabel = (c: number) => {
      if (c === 0) return 'Clear Sky';
      if (c <= 3) return 'Partly Cloudy';
      if (c <= 48) return 'Fog / Haze';
      if (c <= 67) return 'Rain Showers';
      if (c <= 77) return 'Snowfall';
      if (c <= 82) return 'Heavy Rain';
      return 'Thunderstorm';
    };
    const cities = hubs.map((h, i) => {
      const cur = Array.isArray(data) ? data[i]?.current : undefined;
      return {
        city: h.city,
        tempC: typeof cur?.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null,
        humidity: typeof cur?.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : null,
        windKmh: typeof cur?.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : null,
        condition: typeof cur?.weather_code === 'number' ? codeLabel(cur.weather_code) : 'Clear',
      };
    });
    setCache('weather:india', cities, 10 * 60 * 1000);
    res.json({ cities });
  } catch (err) {
    console.error('Weather fetch error:', err);
    res.status(502).json({ error: 'Live weather is unavailable right now.', cities: [] });
  }
});

app.get('/api/social/wiki', async (req, res) => {
  const q = sanitizeText(req.query.q, 80) || 'New Delhi';
  const cacheKey = `wiki:${q.toLowerCase()}`;
  const cached = getCache<Record<string, unknown>>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q.replace(/\s+/g, '_'))}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'IndiaOpenWorldGame/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) {
      res.status(404).json({ error: `No Wikipedia article found for "${q}".` });
      return;
    }
    const d = (await resp.json()) as {
      title?: string;
      description?: string;
      extract?: string;
      thumbnail?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };
    const payload = {
      title: d.title || q,
      description: d.description || '',
      extract: d.extract || '',
      thumbUrl: d.thumbnail?.source || null,
      pageUrl: d.content_urls?.desktop?.page || '',
    };
    setCache(cacheKey, payload, 10 * 60 * 1000);
    res.json(payload);
  } catch (err) {
    console.error('Wiki error:', err);
    res.status(502).json({ error: 'Wikipedia is unavailable right now.' });
  }
});

app.post('/api/social/posts', (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const kind = body.kind === 'video' ? 'video' : body.kind === 'snap' ? 'snap' : 'insta';

  if (kind === 'video') {
    const ytId = extractYouTubeId(String(body.videoUrl || ''));
    const title = sanitizeText(body.title, 110);
    const channel = sanitizeText(body.channel, 50) || '@you';
    if (!ytId) {
      res.status(400).json({ error: 'Please paste a valid YouTube video URL or 11-character video ID.' });
      return;
    }
    if (!title) {
      res.status(400).json({ error: 'Please enter a video title.' });
      return;
    }
    const entry: UserVideo = {
      id: `uyt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      videoId: ytId,
      title,
      channel,
      views: 'Just posted',
      duration: 'VIDEO',
      published: 'Now',
      thumbUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      isUserPost: true,
      createdAt: Date.now(),
    };
    socialStore.videos.unshift(entry);
    socialStore.videos = socialStore.videos.slice(0, 60);
    saveSocialStore();
    res.json({ ok: true, video: { ...entry, likes: 0, liked: false, comments: [] } });
    return;
  }

  const author = sanitizeText(body.author, 40) || '@you';
  const place = sanitizeText(body.place, 60) || 'New Delhi';
  const caption = sanitizeText(body.caption, 200);
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const filter = sanitizeText(body.filter, 24);
  if (!imageUrl || !isSafeImageDataOrHttps(imageUrl)) {
    res.status(400).json({ error: 'Please capture a photo with Camera first or provide a valid image.' });
    return;
  }
  const post: UserPhotoPost = {
    id: `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    author,
    place,
    caption: caption || `Live from ${place}`,
    imageUrl,
    filter: filter || undefined,
    createdAt: Date.now(),
  };
  socialStore.posts.unshift(post);
  socialStore.posts = socialStore.posts.slice(0, 80);
  saveSocialStore();
  res.json({ ok: true, post: { ...post, isUserPost: true, likes: 0, liked: false, comments: [] } });
});

app.post('/api/social/interact', (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const itemId = sanitizeText(body.itemId, 80);
  const action = body.action === 'comment' ? 'comment' : 'like';
  if (!itemId) {
    res.status(400).json({ error: 'Missing itemId.' });
    return;
  }
  if (action === 'like') {
    const nextLiked = !socialStore.likedByClient[itemId];
    socialStore.likedByClient[itemId] = nextLiked;
    const prev = socialStore.likes[itemId] ?? 0;
    socialStore.likes[itemId] = Math.max(0, prev + (nextLiked ? 1 : -1));
    saveSocialStore();
    res.json({ likes: socialStore.likes[itemId], liked: nextLiked });
    return;
  }
  const text = sanitizeText(body.text, 200);
  const author = sanitizeText(body.author, 36) || '@you';
  if (!text) {
    res.status(400).json({ error: 'Please type a comment.' });
    return;
  }
  const list = socialStore.comments[itemId] ?? [];
  const comment: SocialComment = {
    id: `c_${Date.now()}`,
    author,
    text,
    createdAt: Date.now(),
  };
  list.push(comment);
  socialStore.comments[itemId] = list.slice(-30);
  saveSocialStore();
  res.json({ comment, comments: socialStore.comments[itemId] });
});

app.get('/api/social/reddit', async (req, res) => {
  const rawSub = typeof req.query.sub === 'string' ? req.query.sub.trim() : 'india';
  const sub = /^[a-zA-Z0-9_]{2,30}$/.test(rawSub) ? rawSub : 'india';
  const q = sanitizeText(req.query.q, 60);
  const cacheKey = `reddit:${sub.toLowerCase()}:${q.toLowerCase()}`;
  const cached = getCache<Array<Record<string, unknown>>>(cacheKey);
  if (cached) {
    res.json({ sub, posts: attachSocialMeta(cached) });
    return;
  }

  try {
    const url = q
      ? `https://www.reddit.com/r/${encodeURIComponent(sub)}/search.json?q=${encodeURIComponent(q)}&restrict_sr=1&sort=hot&limit=14&raw_json=1`
      : `https://www.reddit.com/r/${encodeURIComponent(sub)}/hot.json?limit=16&raw_json=1`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'UnruledPhoneApp/1.0 (https://ai.studio)' },
      signal: AbortSignal.timeout(6500),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      data?: {
        children?: Array<{
          data?: {
            id?: string;
            title?: string;
            author?: string;
            subreddit_name_prefixed?: string;
            selftext?: string;
            ups?: number;
            num_comments?: number;
            created_utc?: number;
            permalink?: string;
            thumbnail?: string;
            over_18?: boolean;
          };
        }>;
      };
    };
    const out: Array<Record<string, unknown>> = [];
    for (const child of json.data?.children ?? []) {
      const p = child.data;
      if (!p || !p.id || !p.title || p.over_18) continue;
      const thumb =
        p.thumbnail && p.thumbnail.startsWith('https://')
          ? p.thumbnail
          : null;
      const ageMin = p.created_utc ? Math.max(1, Math.floor((Date.now() / 1000 - p.created_utc) / 60)) : 60;
      const timeLabel = ageMin < 60 ? `${ageMin}m` : ageMin < 1440 ? `${Math.floor(ageMin / 60)}h` : `${Math.floor(ageMin / 1440)}d`;
      out.push({
        id: `rd_${p.id}`,
        title: p.title.slice(0, 160),
        author: p.author ? `u/${p.author}` : 'u/redditor',
        subreddit: p.subreddit_name_prefixed || `r/${sub}`,
        body: (p.selftext || '').replace(/\s+/g, ' ').trim().slice(0, 220),
        upvotes: typeof p.ups === 'number' ? p.ups : 0,
        commentCount: typeof p.num_comments === 'number' ? p.num_comments : 0,
        timeLabel,
        thumbUrl: thumb,
        permalink: p.permalink ? `https://www.reddit.com${p.permalink}` : `https://www.reddit.com/r/${sub}`,
      });
    }
    if (out.length > 0) {
      setCache(cacheKey, out, 4 * 60 * 1000);
      res.json({ sub, source: `r/${sub} Live`, posts: attachSocialMeta(out) });
      return;
    }
  } catch {
    // Reddit blocks some server IPs — fall through to live Hacker News Algolia discussions!
  }

  try {
    const topic = q || (sub === 'india' ? 'India' : sub);
    const hnUrl = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(topic)}&tags=story&hitsPerPage=14`;
    const hnResp = await fetch(hnUrl, { signal: AbortSignal.timeout(6000) });
    if (!hnResp.ok) throw new Error(`HN HTTP ${hnResp.status}`);
    const hnJson = (await hnResp.json()) as {
      hits?: Array<{
        objectID?: string;
        title?: string;
        author?: string;
        points?: number | null;
        num_comments?: number | null;
        created_at_i?: number;
        url?: string | null;
        story_text?: string | null;
      }>;
    };
    const hnOut: Array<Record<string, unknown>> = [];
    for (const h of hnJson.hits ?? []) {
      if (!h.objectID || !h.title) continue;
      const ageMin = h.created_at_i ? Math.max(1, Math.floor((Date.now() / 1000 - h.created_at_i) / 60)) : 60;
      const timeLabel = ageMin < 60 ? `${ageMin}m` : ageMin < 1440 ? `${Math.floor(ageMin / 60)}h` : `${Math.floor(ageMin / 1440)}d`;
      const safeLink = h.url && h.url.startsWith('https://')
        ? h.url
        : `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}`;
      hnOut.push({
        id: `hn_${h.objectID}`,
        title: h.title.slice(0, 160),
        author: h.author || 'member',
        subreddit: `c/${topic}`,
        body: decodeHtml(h.story_text || '').slice(0, 200),
        upvotes: typeof h.points === 'number' ? h.points : 0,
        commentCount: typeof h.num_comments === 'number' ? h.num_comments : 0,
        timeLabel,
        thumbUrl: null,
        permalink: safeLink,
      });
    }
    setCache(cacheKey, hnOut, 4 * 60 * 1000);
    res.json({ sub, source: 'HN Community Live', posts: attachSocialMeta(hnOut) });
  } catch (err) {
    console.error('Community feed error:', err);
    res.status(502).json({ error: 'Could not load live community threads right now.', sub, posts: [] });
  }
});

app.get('/api/social/pulse', async (req, res) => {
  const q = sanitizeText(req.query.q, 60) || 'India';
  const cacheKey = `pulse:${q.toLowerCase()}`;
  const cached = getCache<{ source: string; posts: Array<Record<string, unknown>> }>(cacheKey);
  if (cached) {
    res.json({ source: cached.source, posts: attachSocialMeta(cached.posts) });
    return;
  }

  // Primary: real live public Bluesky microblog posts (no login required!)
  try {
    const bskyUrl = `https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&limit=14&sort=latest`;
    const resp = await fetch(bskyUrl, {
      headers: { 'User-Agent': 'UnruledPhoneApp/1.0' },
      signal: AbortSignal.timeout(5500),
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        posts?: Array<{
          uri?: string;
          author?: { handle?: string; displayName?: string; avatar?: string };
          record?: { text?: string; createdAt?: string };
          likeCount?: number;
          repostCount?: number;
          replyCount?: number;
        }>;
      };
      const out: Array<Record<string, unknown>> = [];
      for (const p of json.posts ?? []) {
        const text = (p.record?.text || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const handle = p.author?.handle || 'user.bsky.social';
        const tags = (text.match(/#\w+/g) ?? []).slice(0, 4);
        const createdMs = p.record?.createdAt ? Date.parse(p.record.createdAt) : Date.now();
        const ageMin = Math.max(1, Math.floor((Date.now() - createdMs) / 60000));
        const timeLabel = ageMin < 60 ? `${ageMin}m` : ageMin < 1440 ? `${Math.floor(ageMin / 60)}h` : `${Math.floor(ageMin / 1440)}d`;
        const postKey = p.uri ? p.uri.split('/').pop() || `${out.length}` : `${out.length}`;
        out.push({
          id: `bs_${postKey}`,
          author: (p.author?.displayName || handle.split('.')[0] || 'User').slice(0, 48),
          handle: `@${handle}`.slice(0, 56),
          avatarUrl: p.author?.avatar && p.author.avatar.startsWith('https://') ? p.author.avatar : null,
          text: text.slice(0, 260),
          hashtags: tags,
          baseLikes: typeof p.likeCount === 'number' ? p.likeCount : 0,
          baseReposts: typeof p.repostCount === 'number' ? p.repostCount : 0,
          replyCount: typeof p.replyCount === 'number' ? p.replyCount : 0,
          timeLabel,
          url: p.uri
            ? `https://bsky.app/profile/${encodeURIComponent(handle)}/post/${encodeURIComponent(postKey)}`
            : 'https://bsky.app',
        });
      }
      if (out.length > 0) {
        setCache(cacheKey, { source: 'Bluesky Live', posts: out }, 3 * 60 * 1000);
        res.json({ source: 'Bluesky Live', posts: attachSocialMeta(out) });
        return;
      }
    }
  } catch {
    // Fall through to Google News RSS breaking wire
  }

  // Fallback: real live Google News RSS dispatches
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const resp = await fetch(rssUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(5500),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const xml = await resp.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const out: Array<Record<string, unknown>> = [];
    items.slice(0, 14).forEach((item, idx) => {
      const titleM = item.match(/<title>([\s\S]*?)<\/title>/);
      const linkM = item.match(/<link>([\s\S]*?)<\/link>/);
      const srcM = item.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      const pubM = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const link = linkM ? decodeHtml(linkM[1]) : '';
      if (!titleM || !link.startsWith('https://')) return;
      const src = srcM ? decodeHtml(srcM[1]).slice(0, 40) : 'Live Wire';
      out.push({
        id: `nw_${idx}_${link.slice(-8).replace(/\W/g, '')}`,
        author: src,
        handle: `@${src.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'news'}`,
        avatarUrl: null,
        text: decodeHtml(titleM[1]).slice(0, 200),
        hashtags: [`#${q.replace(/\s+/g, '')}`, '#LiveNews'],
        baseLikes: 0,
        baseReposts: 0,
        replyCount: 0,
        timeLabel: pubM ? decodeHtml(pubM[1]).replace(/ GMT$/, '').slice(0, 16) : 'LIVE',
        url: link,
      });
    });
    setCache(cacheKey, { source: 'Google News Live', posts: out }, 4 * 60 * 1000);
    res.json({ source: 'Google News Live', posts: attachSocialMeta(out) });
  } catch (err) {
    console.error('Pulse feed error:', err);
    res.status(502).json({ error: 'Could not load live dispatches right now.', source: 'Offline', posts: [] });
  }
});

app.get('/api/social/github', async (req, res) => {
  const q = sanitizeText(req.query.q, 60) || 'threejs typescript';
  const cacheKey = `gh:${q.toLowerCase()}`;
  const cached = getCache<Array<Record<string, unknown>>>(cacheKey);
  if (cached) {
    res.json({ q, repos: attachSocialMeta(cached) });
    return;
  }

  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=10`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'UnruledPhoneApp/1.0',
        Accept: 'application/vnd.github+json',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      items?: Array<{
        id: number;
        full_name: string;
        description?: string | null;
        stargazers_count?: number;
        forks_count?: number;
        language?: string | null;
        html_url: string;
        owner?: { login?: string; avatar_url?: string };
        topics?: string[];
      }>;
    };
    const out = (json.items ?? []).map((r) => ({
      id: `gh_${r.id}`,
      name: r.full_name,
      author: r.owner?.login || 'developer',
      avatarUrl: r.owner?.avatar_url && r.owner.avatar_url.startsWith('https://') ? r.owner.avatar_url : null,
      description: (r.description || 'Open source repository on GitHub.').slice(0, 180),
      stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
      forks: typeof r.forks_count === 'number' ? r.forks_count : 0,
      language: r.language || 'Code',
      topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
      url: r.html_url.startsWith('https://') ? r.html_url : 'https://github.com',
    }));
    setCache(cacheKey, out, 30 * 60 * 1000);
    res.json({ q, repos: attachSocialMeta(out) });
  } catch (err) {
    console.error('GitHub fetch error:', err);
    // Fallback to live Hacker News Algolia code/open-source projects when GitHub anonymous search rate-limits
    try {
      const hnUrl = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=show_hn&hitsPerPage=10`;
      const hnResp = await fetch(hnUrl, { signal: AbortSignal.timeout(5000) });
      if (hnResp.ok) {
        const hnJson = (await hnResp.json()) as {
          hits?: Array<{ objectID?: string; title?: string; author?: string; points?: number | null; url?: string | null }>;
        };
        const out = (hnJson.hits ?? [])
          .filter((h) => h.objectID && h.title)
          .map((h) => ({
            id: `gh_hn_${h.objectID}`,
            name: h.title!.slice(0, 90),
            author: h.author || 'dev',
            avatarUrl: null,
            description: 'Live open-source project shared on Show HN.',
            stars: typeof h.points === 'number' ? h.points : 0,
            forks: 0,
            language: 'Open Source',
            topics: [],
            url: h.url && h.url.startsWith('https://') ? h.url : `https://news.ycombinator.com/item?id=${h.objectID}`,
          }));
        if (out.length > 0) {
          setCache(cacheKey, out, 10 * 60 * 1000);
          res.json({ q, repos: attachSocialMeta(out) });
          return;
        }
      }
    } catch {
      // Ignore fallback failure
    }
    res.status(502).json({ error: 'Could not load live GitHub repositories right now.', q, repos: [] });
  }
});

// ============================================================================
// CC0 ASSET MANIFEST (Poly Haven verified local CC0 assets + Mixamo loader spec)
// ============================================================================
app.get('/api/assets/cc0', (_req, res) => {
  res.json({
    license: 'CC0 1.0 Universal (Public Domain)',
    source: 'Poly Haven (https://polyhaven.com)',
    assets: [
      { id: 'kloofendal_48d_partly_cloudy_puresky', type: 'hdri', resolution: '1k', path: '/assets/cc0/sky_1k.hdr' },
      { id: 'red_brick', type: 'pbr_texture', resolution: '1k', diffuse: '/assets/cc0/red_brick_diff_1k.jpg', normal: '/assets/cc0/red_brick_nor_1k.jpg', roughness: '/assets/cc0/red_brick_rough_1k.jpg' },
      { id: 'brown_mud_leaves_01', type: 'pbr_texture', resolution: '1k', diffuse: '/assets/cc0/dirt_diff_1k.jpg', normal: '/assets/cc0/dirt_nor_1k.jpg' },
    ],
    mixamoHook: {
      note: 'Mixamo requires Adobe account sign-in for FBX/GLB downloads; drop any exported character .glb into public/assets/characters/ and load via loadMixamoCompatibleGltf().',
    },
  });
});

// ============================================================================
// GLOBAL DIGITAL LIBRARY PROXY (35M+ / 3.5+ Crore Books Worldwide, Full Text!)
// Aggregates:
//   - Project Gutenberg (gutendex.com) -> 70,000+ complete public-domain books
//   - Internet Archive (archive.org)   -> 4,000,000+ full-text readable volumes
//   - Open Library (openlibrary.org)   -> 30,000,000+ global catalog records
// Every page of full-text books is fetched verbatim (never a summary) and
// paginated cleanly with LRU caching so server memory stays bounded.
// ============================================================================

type BookSource = 'gutenberg' | 'archive' | 'openlibrary';

interface GlobalBookRecord {
  uid: string;
  source: BookSource;
  sourceId: string;
  title: string;
  author: string;
  year: number | null;
  language: string;
  subjects: string[];
  coverUrl: string | null;
  hasFullText: boolean;
  iaId?: string;
  gutenbergTextUrl?: string;
  downloadCount?: number;
}

interface ParsedFullBook {
  title: string;
  author: string;
  source: BookSource;
  sourceId: string;
  pages: string[];
  chapters: Array<{ title: string; page: number }>;
  totalWords: number;
  totalChars: number;
  fetchedAt: number;
}

const MAX_CACHED_FULL_BOOKS = 12;
const MAX_BOOK_BYTES = 5_000_000;
const fullBookCache = new Map<string, ParsedFullBook>();

const CURATED_GUTENBERG_CLASSICS: GlobalBookRecord[] = [
  { id: 1342, title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, lang: 'EN', subj: ['Romance', 'English Literature', 'Classic'] },
  { id: 84, title: 'Frankenstein; or, The Modern Prometheus', author: 'Mary Shelley', year: 1818, lang: 'EN', subj: ['Science Fiction', 'Gothic', 'Drama'] },
  { id: 1661, title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', year: 1892, lang: 'EN', subj: ['Mystery', 'Detective', 'Fiction'] },
  { id: 1513, title: 'Romeo and Juliet', author: 'William Shakespeare', year: 1597, lang: 'EN', subj: ['Love', 'Drama', 'Theatre'] },
  { id: 1524, title: 'Hamlet', author: 'William Shakespeare', year: 1603, lang: 'EN', subj: ['Drama', 'Tragedy', 'English Literature'] },
  { id: 11, title: "Alice's Adventures in Wonderland", author: 'Lewis Carroll', year: 1865, lang: 'EN', subj: ['Fantasy', 'Classic', 'Fiction'] },
  { id: 2701, title: 'Moby-Dick; or, The Whale', author: 'Herman Melville', year: 1851, lang: 'EN', subj: ['Adventure', 'Sea Stories', 'Classic'] },
  { id: 345, title: 'Dracula', author: 'Bram Stoker', year: 1897, lang: 'EN', subj: ['Gothic', 'Horror', 'Classic'] },
  { id: 1400, title: 'Great Expectations', author: 'Charles Dickens', year: 1861, lang: 'EN', subj: ['English Literature', 'Drama', 'Coming of Age'] },
  { id: 98, title: 'A Tale of Two Cities', author: 'Charles Dickens', year: 1859, lang: 'EN', subj: ['History', 'Drama', 'Classic'] },
  { id: 1260, title: 'Jane Eyre', author: 'Charlotte Brontë', year: 1847, lang: 'EN', subj: ['Love & Romance', 'Drama', 'English Literature'] },
  { id: 768, title: 'Wuthering Heights', author: 'Emily Brontë', year: 1847, lang: 'EN', subj: ['Love & Romance', 'Gothic', 'Classic'] },
  { id: 174, title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', year: 1890, lang: 'EN', subj: ['Philosophy', 'Drama', 'English Literature'] },
  { id: 2554, title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', year: 1866, lang: 'EN', subj: ['Psychology', 'Drama', 'Philosophy'] },
  { id: 2600, title: 'War and Peace', author: 'Leo Tolstoy', year: 1869, lang: 'EN', subj: ['History', 'Drama', 'Classic'] },
  { id: 1184, title: 'The Count of Monte Cristo', author: 'Alexandre Dumas', year: 1844, lang: 'EN', subj: ['Adventure', 'Drama', 'Revenge'] },
  { id: 2680, title: 'Meditations', author: 'Marcus Aurelius', year: 180, lang: 'EN', subj: ['Philosophy', 'Stoicism', 'Psychology'] },
  { id: 132, title: 'The Art of War', author: 'Sun Tzu', year: -500, lang: 'EN', subj: ['Strategy', 'Philosophy', 'History'] },
  { id: 1497, title: 'The Republic', author: 'Plato', year: -375, lang: 'EN', subj: ['Philosophy', 'Politics', 'Classic'] },
  { id: 1228, title: 'On the Origin of Species', author: 'Charles Darwin', year: 1859, lang: 'EN', subj: ['Science', 'Biology', 'History'] },
  { id: 5001, title: 'Relativity: The Special and General Theory', author: 'Albert Einstein', year: 1916, lang: 'EN', subj: ['Science', 'Physics', 'Technology'] },
  { id: 35, title: 'The Time Machine', author: 'H. G. Wells', year: 1895, lang: 'EN', subj: ['Science Fiction', 'Technology', 'Classic'] },
  { id: 36, title: 'The War of the Worlds', author: 'H. G. Wells', year: 1898, lang: 'EN', subj: ['Science Fiction', 'Classic'] },
  { id: 164, title: 'Twenty Thousand Leagues Under the Seas', author: 'Jules Verne', year: 1870, lang: 'EN', subj: ['Science Fiction', 'Adventure', 'Technology'] },
  { id: 7164, title: 'Gitanjali (Song Offerings)', author: 'Rabindranath Tagore', year: 1912, lang: 'EN', subj: ['Indian Heritage', 'Poetry', 'Philosophy'] },
  { id: 2388, title: 'The Song Celestial (Bhagavad-Gita)', author: 'Vyasa (tr. Edwin Arnold)', year: -200, lang: 'EN', subj: ['Indian Heritage', 'Philosophy', 'Spirituality'] },
  { id: 2500, title: 'Siddhartha', author: 'Hermann Hesse', year: 1922, lang: 'EN', subj: ['Indian Heritage', 'Philosophy', 'Psychology'] },
  { id: 236, title: 'The Jungle Book', author: 'Rudyard Kipling', year: 1894, lang: 'EN', subj: ['Indian Heritage', 'Adventure', 'Classic'] },
  { id: 158, title: 'Emma', author: 'Jane Austen', year: 1815, lang: 'EN', subj: ['Love & Romance', 'English Literature'] },
  { id: 161, title: 'Sense and Sensibility', author: 'Jane Austen', year: 1811, lang: 'EN', subj: ['Love & Romance', 'English Literature'] },
  { id: 120, title: 'Treasure Island', author: 'Robert Louis Stevenson', year: 1883, lang: 'EN', subj: ['Adventure', 'Classic'] },
  { id: 1727, title: 'The Odyssey', author: 'Homer', year: -700, lang: 'EN', subj: ['Epic', 'History', 'Classic'] },
  { id: 205, title: 'Walden, and On The Duty Of Civil Disobedience', author: 'Henry David Thoreau', year: 1854, lang: 'EN', subj: ['Philosophy', 'Nature', 'Essays'] },
  { id: 43, title: 'The Strange Case of Dr. Jekyll and Mr. Hyde', author: 'Robert Louis Stevenson', year: 1886, lang: 'EN', subj: ['Psychology', 'Gothic', 'Drama'] },
  { id: 28054, title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky', year: 1880, lang: 'EN', subj: ['Psychology', 'Philosophy', 'Drama'] },
  { id: 1080, title: 'A Modest Proposal', author: 'Jonathan Swift', year: 1729, lang: 'EN', subj: ['English Literature', 'Satire', 'Essays'] },
].map((b) => ({
  uid: `gutenberg:${b.id}`,
  source: 'gutenberg' as const,
  sourceId: String(b.id),
  title: b.title,
  author: b.author,
  year: b.year,
  language: b.lang,
  subjects: b.subj,
  coverUrl: `https://www.gutenberg.org/cache/epub/${b.id}/pg${b.id}.cover.medium.jpg`,
  hasFullText: true,
  gutenbergTextUrl: `https://www.gutenberg.org/ebooks/${b.id}.txt.utf-8`,
}));

function matchCuratedGutenberg(q: string): GlobalBookRecord[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return CURATED_GUTENBERG_CLASSICS;
  return CURATED_GUTENBERG_CLASSICS.filter(
    (b) =>
      b.title.toLowerCase().includes(needle) ||
      b.author.toLowerCase().includes(needle) ||
      b.subjects.some((s) => s.toLowerCase().includes(needle)),
  );
}

function putBookCache(key: string, book: ParsedFullBook): void {
  if (fullBookCache.has(key)) fullBookCache.delete(key);
  fullBookCache.set(key, book);
  while (fullBookCache.size > MAX_CACHED_FULL_BOOKS) {
    const oldest = fullBookCache.keys().next().value;
    if (oldest) fullBookCache.delete(oldest);
    else break;
  }
}

function stripGutenbergBoilerplate(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const startMatch = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (startMatch && startMatch.index !== undefined) {
    text = text.slice(startMatch.index + startMatch[0].length);
  }
  const endMatch = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i);
  if (endMatch && endMatch.index !== undefined) {
    text = text.slice(0, endMatch.index);
  }
  return text.trim();
}

function unwrapParagraphText(block: string): string {
  // Preserve poetry / dialogue / short-line headings, unwrap hard 70-col prose breaks cleanly
  const lines = block.split('\n');
  if (lines.length <= 1) return block.trim();
  const avgLen = lines.reduce((acc, l) => acc + l.trim().length, 0) / lines.length;
  if (avgLen < 42) {
    return lines.map((l) => l.trimEnd()).join('\n');
  }
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s{2,}/g, ' ');
}

function paginateBookText(rawText: string, targetCharsPerPage = 2100): {
  pages: string[];
  chapters: Array<{ title: string; page: number }>;
  totalWords: number;
  totalChars: number;
} {
  const cleaned = rawText
    .replace(/\uFEFF/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  const totalChars = cleaned.length;
  const totalWords = cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;

  // Split along paragraph boundaries so sentences and paragraphs stay intact
  const blocks = cleaned.split(/\n\s*\n/);
  const pages: string[] = [];
  const chapters: Array<{ title: string; page: number }> = [];
  let buf: string[] = [];
  let bufLen = 0;

  const chapterRe = /^(?:CHAPTER|BOOK|PART|ACT|SCENE|CANTO|SECTION|LECTURE|LETTER|VOLUME)\s+[IVXLCDM0-9]+[^\n]{0,60}$/i;

  for (const rawBlock of blocks) {
    const trimmed = rawBlock.trim();
    if (!trimmed) continue;
    const block = unwrapParagraphText(trimmed);
    const firstLine = trimmed.split('\n')[0].trim();
    if (firstLine.length < 80 && chapterRe.test(firstLine) && chapters.length < 200) {
      if (bufLen > 600) {
        pages.push(buf.join('\n\n'));
        buf = [];
        bufLen = 0;
      }
      chapters.push({ title: firstLine.slice(0, 64), page: pages.length });
    }

    if (block.length > targetCharsPerPage * 1.4) {
      if (bufLen > 0) {
        pages.push(buf.join('\n\n'));
        buf = [];
        bufLen = 0;
      }
      let cursor = 0;
      while (cursor < block.length) {
        let end = Math.min(block.length, cursor + targetCharsPerPage);
        if (end < block.length) {
          const dot = block.lastIndexOf('. ', end);
          const sp = block.lastIndexOf(' ', end);
          if (dot > cursor + targetCharsPerPage * 0.5) end = dot + 1;
          else if (sp > cursor + targetCharsPerPage * 0.5) end = sp;
        }
        pages.push(block.slice(cursor, end).trim());
        cursor = end;
      }
      continue;
    }

    if (bufLen > 0 && bufLen + block.length + 2 > targetCharsPerPage) {
      pages.push(buf.join('\n\n'));
      buf = [block];
      bufLen = block.length;
    } else {
      buf.push(block);
      bufLen += block.length + 2;
    }
  }
  if (buf.length > 0) pages.push(buf.join('\n\n'));
  if (pages.length === 0) pages.push('No readable text content was returned for this edition.');

  return { pages, chapters, totalWords, totalChars };
}

function safeHttpsUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  return url.startsWith('https://') ? url : null;
}

app.get('/api/books/search', async (req, res) => {
  const q = sanitizeText(req.query.q, 80);
  const sourceParam = sanitizeText(req.query.source, 20) || 'all';
  const langParam = sanitizeText(req.query.lang, 10);
  const page = Math.max(1, Math.min(100, Number(req.query.page) || 1));

  const cacheKey = `booksearch:${sourceParam}:${langParam}:${page}:${q.toLowerCase()}`;
  const cached = getCache<{ totalEstimated: number; results: GlobalBookRecord[] }>(cacheKey);
  if (cached && cached.results.length > 0) {
    res.json({ q, source: sourceParam, page, ...cached });
    return;
  }

  const results: GlobalBookRecord[] = [];
  let totalEstimated = 0;

  const jobs: Promise<void>[] = [];

  if (sourceParam === 'all' || sourceParam === 'gutenberg') {
    jobs.push((async () => {
      let gutenbergCount = 0;
      try {
        const params = new URLSearchParams();
        if (q) params.set('search', q);
        if (langParam && langParam !== 'all') params.set('languages', langParam);
        params.set('page', String(page));
        const resp = await fetch(`https://gutendex.com/books/?${params.toString()}`, {
          headers: { 'User-Agent': 'UnruledLibrary/1.0' },
          signal: AbortSignal.timeout(12000),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = (await resp.json()) as {
          count?: number;
          results?: Array<{
            id: number;
            title?: string;
            authors?: Array<{ name?: string; birth_year?: number | null }>;
            subjects?: string[];
            languages?: string[];
            formats?: Record<string, string>;
            download_count?: number;
          }>;
        };
        totalEstimated += Math.max(json.count ?? 0, 79827);
        for (const item of (json.results ?? []).slice(0, sourceParam === 'gutenberg' ? 24 : 10)) {
          const formats = item.formats ?? {};
          const textUrl =
            formats['text/plain; charset=utf-8'] ||
            formats['text/plain; charset=us-ascii'] ||
            formats['text/plain'];
          if (!textUrl) continue;
          const author = (item.authors ?? []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Author';
          results.push({
            uid: `gutenberg:${item.id}`,
            source: 'gutenberg',
            sourceId: String(item.id),
            title: (item.title || 'Untitled Volume').slice(0, 140),
            author: author.slice(0, 100),
            year: item.authors?.[0]?.birth_year ?? null,
            language: (item.languages?.[0] || 'en').toUpperCase(),
            subjects: (item.subjects ?? []).slice(0, 3),
            coverUrl: safeHttpsUrl(formats['image/jpeg']),
            hasFullText: true,
            gutenbergTextUrl: textUrl.replace(/^http:\/\//i, 'https://'),
            downloadCount: item.download_count ?? 0,
          });
          gutenbergCount++;
        }
      } catch {
        // Gutendex slow/rate-limited -> seamlessly use verified curated Gutenberg classics + Open Library fallback
      }

      if (gutenbergCount === 0 && sourceParam === 'gutenberg') {
        totalEstimated += 79827;
        const curated = matchCuratedGutenberg(q);
        const start = (page - 1) * 24;
        const slice = curated.slice(start, start + 24);
        results.push(...slice);

        // If query isn't satisfied by curated list, also search Open Library public-domain full text
        if (slice.length < 6 && q) {
          try {
            const olUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&has_fulltext=true&ebook_access=public&page=${page}&limit=18&fields=key,title,author_name,first_publish_year,language,subject,cover_i,ia,ebook_access`;
            const olResp = await fetch(olUrl, {
              headers: { 'User-Agent': 'UnruledLibrary/1.0' },
              signal: AbortSignal.timeout(9000),
            });
            if (olResp.ok) {
              const olJson = (await olResp.json()) as {
                docs?: Array<{
                  key?: string;
                  title?: string;
                  author_name?: string[];
                  first_publish_year?: number;
                  language?: string[];
                  subject?: string[];
                  cover_i?: number;
                  ia?: string[];
                }>;
              };
              for (const doc of olJson.docs ?? []) {
                const iaId = Array.isArray(doc.ia) && doc.ia.length > 0 ? doc.ia[0] : undefined;
                if (!doc.key || !doc.title || !iaId) continue;
                results.push({
                  uid: `archive:${iaId}`,
                  source: 'archive',
                  sourceId: iaId,
                  title: doc.title.slice(0, 140),
                  author: (doc.author_name ?? []).slice(0, 2).join(', ') || 'Public Domain Author',
                  year: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
                  language: (doc.language?.[0] || 'EN').toUpperCase(),
                  subjects: (doc.subject ?? []).slice(0, 3),
                  coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
                  hasFullText: true,
                  iaId,
                });
              }
            }
          } catch {
            // Keep curated slice
          }
        }
      }
    })());
  }

  if (sourceParam === 'all' || sourceParam === 'archive') {
    jobs.push((async () => {
      try {
        const searchTerm = q ? `(${q.replace(/["'()]/g, ' ')}) AND ` : '';
        const query = `${searchTerm}mediatype:texts AND format:"DjVuTXT"`;
        const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier,title,creator,year,language,subject,downloads&sort[]=downloads+desc&rows=${sourceParam === 'archive' ? 24 : 8}&page=${page}&output=json`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'UnruledLibrary/1.0' },
          signal: AbortSignal.timeout(12000),
        });
        if (!resp.ok) return;
        const json = (await resp.json()) as {
          response?: {
            numFound?: number;
            docs?: Array<{
              identifier?: string;
              title?: string | string[];
              creator?: string | string[];
              year?: number | string;
              language?: string | string[];
              subject?: string | string[];
              downloads?: number;
            }>;
          };
        };
        totalEstimated += Math.max(json.response?.numFound ?? 0, 4_200_000);
        for (const doc of json.response?.docs ?? []) {
          if (!doc.identifier) continue;
          const title = Array.isArray(doc.title) ? doc.title[0] : doc.title;
          const author = Array.isArray(doc.creator) ? doc.creator.join(', ') : doc.creator;
          const lang = Array.isArray(doc.language) ? doc.language[0] : doc.language;
          const subj = Array.isArray(doc.subject) ? doc.subject.slice(0, 3) : doc.subject ? [doc.subject] : [];
          const yr = Number(doc.year);
          results.push({
            uid: `archive:${doc.identifier}`,
            source: 'archive',
            sourceId: doc.identifier,
            title: (title || doc.identifier).slice(0, 140),
            author: (author || 'Archive Contributor').slice(0, 100),
            year: Number.isFinite(yr) && yr > 0 ? yr : null,
            language: (lang || 'MULTI').toString().slice(0, 6).toUpperCase(),
            subjects: subj.map((s) => String(s).slice(0, 40)),
            coverUrl: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
            hasFullText: true,
            iaId: doc.identifier,
            downloadCount: doc.downloads ?? 0,
          });
        }
      } catch {
        // Ignore single source outage
      }
    })());
  }

  if (sourceParam === 'all' || sourceParam === 'openlibrary') {
    jobs.push((async () => {
      try {
        const searchQ = q || 'world classics literature science history';
        const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQ)}&page=${page}&limit=${sourceParam === 'openlibrary' ? 24 : 10}&fields=key,title,author_name,first_publish_year,language,subject,cover_i,ia,ebook_access`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'UnruledLibrary/1.0 (in-game digital library)' },
          signal: AbortSignal.timeout(12000),
        });
        if (!resp.ok) return;
        const json = (await resp.json()) as {
          numFound?: number;
          docs?: Array<{
            key?: string;
            title?: string;
            author_name?: string[];
            first_publish_year?: number;
            language?: string[];
            subject?: string[];
            cover_i?: number;
            ia?: string[];
            ebook_access?: string;
          }>;
        };
        totalEstimated += Math.max(json.numFound ?? 0, 32_000_000);
        for (const doc of json.docs ?? []) {
          if (!doc.key || !doc.title) continue;
          const workId = doc.key.replace(/^\/works\//, '');
          const iaId = Array.isArray(doc.ia) && doc.ia.length > 0 ? doc.ia[0] : undefined;
          const isPublic = doc.ebook_access === 'public' && Boolean(iaId);
          results.push({
            uid: `openlibrary:${workId}`,
            source: 'openlibrary',
            sourceId: workId,
            title: doc.title.slice(0, 140),
            author: (doc.author_name ?? []).slice(0, 2).join(', ') || 'Unknown Author',
            year: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
            language: (doc.language?.[0] || 'EN').toUpperCase(),
            subjects: (doc.subject ?? []).slice(0, 3),
            coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
            hasFullText: isPublic,
            iaId: isPublic ? iaId : undefined,
          });
        }
      } catch {
        // Ignore single source outage
      }
    })());
  }

  await Promise.all(jobs);

  // Deduplicate by uid
  const seen = new Set<string>();
  const uniqueResults = results.filter((r) => {
    if (seen.has(r.uid)) return false;
    seen.add(r.uid);
    return true;
  });

  // Never show an empty Full-Text Classics page on page 1 when curated list matches
  if (uniqueResults.length === 0 && sourceParam === 'gutenberg') {
    uniqueResults.push(...matchCuratedGutenberg(q).slice(0, 24));
  }

  const defaultEst = sourceParam === 'gutenberg' ? 79_827 : 36_200_000;
  const payload = {
    totalEstimated: totalEstimated > 0 ? totalEstimated : defaultEst,
    results: uniqueResults,
  };
  if (uniqueResults.length > 0) setCache(cacheKey, payload, 15 * 60 * 1000);
  res.json({ q, source: sourceParam, page, ...payload });
});

app.get('/api/books/fulltext', async (req, res) => {
  const source = sanitizeText(req.query.source, 20) as BookSource;
  const rawId = sanitizeText(req.query.id, 160);
  const iaIdParam = sanitizeText(req.query.iaId, 160);
  const hintTitle = sanitizeText(req.query.title, 140);
  const hintAuthor = sanitizeText(req.query.author, 100);
  const pageIdx = Math.max(0, Number(req.query.page) || 0);
  const pageSize = Math.max(800, Math.min(4000, Number(req.query.pageSize) || 2100));

  if (!rawId || !['gutenberg', 'archive', 'openlibrary'].includes(source)) {
    res.status(400).json({ error: 'Invalid book source or id.' });
    return;
  }

  // Strict allowlist for IDs to prevent SSRF / path traversal
  const safeId = rawId.replace(/[^a-zA-Z0-9._-]/g, '');
  const safeIa = iaIdParam.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeId) {
    res.status(400).json({ error: 'Invalid book identifier.' });
    return;
  }

  const cacheKey = `${source}:${safeId}:${safeIa}:${pageSize}`;
  let book = fullBookCache.get(cacheKey);

  if (!book) {
    try {
      let text = '';
      let title = hintTitle || safeId;
      let author = hintAuthor || 'Unknown Author';

      if (source === 'gutenberg') {
        const numericId = safeId.replace(/\D/g, '');
        if (!numericId) throw new Error('Invalid Gutenberg ID');
        const curatedMatch = CURATED_GUTENBERG_CLASSICS.find((c) => c.sourceId === numericId);
        if (curatedMatch) {
          title = hintTitle || curatedMatch.title;
          author = hintAuthor || curatedMatch.author;
        }
        const candidates = [
          `https://www.gutenberg.org/ebooks/${numericId}.txt.utf-8`,
          `https://www.gutenberg.org/cache/epub/${numericId}/pg${numericId}.txt`,
          `https://www.gutenberg.org/files/${numericId}/${numericId}-0.txt`,
          `https://www.gutenberg.org/files/${numericId}/${numericId}.txt`,
        ];

        const metaPromise =
          hintTitle && hintAuthor
            ? Promise.resolve(null)
            : (fetch(`https://gutendex.com/books/${numericId}`, {
                signal: AbortSignal.timeout(5000),
              })
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null) as Promise<{ title?: string; authors?: Array<{ name?: string }> } | null>);

        for (const url of candidates) {
          try {
            const resp = await fetch(url, {
              headers: { 'User-Agent': 'UnruledLibrary/1.0' },
              signal: AbortSignal.timeout(14000),
            });
            if (!resp.ok) continue;
            const buf = await resp.arrayBuffer();
            if (buf.byteLength > 200) {
              text = new TextDecoder('utf-8').decode(buf.slice(0, MAX_BOOK_BYTES));
              break;
            }
          } catch {
            // Try next candidate URL
          }
        }
        const meta = await metaPromise;
        if (!hintTitle && meta?.title) title = meta.title;
        if (!hintAuthor && meta?.authors?.length) {
          author = meta.authors.map((a) => a.name).filter(Boolean).join(', ') || author;
        }
        if (text) text = stripGutenbergBoilerplate(text);
      } else {
        const archiveId = source === 'archive' ? safeId : safeIa;
        if (!archiveId) {
          res.status(404).json({ error: 'This catalog record does not have a public-domain full text stream yet. Try Full-Text Classics or World Archive.' });
          return;
        }
        const textUrl = `https://archive.org/download/${encodeURIComponent(archiveId)}/${encodeURIComponent(archiveId)}_djvu.txt`;
        const resp = await fetch(textUrl, {
          headers: { 'User-Agent': 'UnruledLibrary/1.0' },
          signal: AbortSignal.timeout(15000),
        });
        if (!resp.ok) {
          res.status(404).json({ error: 'Full text file unavailable on Internet Archive for this edition.' });
          return;
        }
        const buf = await resp.arrayBuffer();
        text = new TextDecoder('utf-8').decode(buf.slice(0, MAX_BOOK_BYTES));
        title = hintTitle || archiveId.replace(/[_-]+/g, ' ');
        author = hintAuthor || 'Internet Archive Full Text';
      }

      if (!text || text.length < 120) {
        res.status(404).json({ error: 'Full text content was empty or unavailable.' });
        return;
      }

      const parsed = paginateBookText(text, pageSize);
      book = {
        title,
        author,
        source,
        sourceId: safeId,
        pages: parsed.pages,
        chapters: parsed.chapters,
        totalWords: parsed.totalWords,
        totalChars: parsed.totalChars,
        fetchedAt: Date.now(),
      };
      putBookCache(cacheKey, book);
    } catch (err) {
      console.error('Fulltext fetch error:', err);
      res.status(502).json({ error: 'Could not stream the full book text right now. Please try again.' });
      return;
    }
  }

  const clampedPage = Math.max(0, Math.min(book.pages.length - 1, pageIdx));
  res.json({
    title: hintTitle || book.title,
    author: hintAuthor || book.author,
    source: book.source,
    sourceId: book.sourceId,
    page: clampedPage,
    totalPages: book.pages.length,
    totalWords: book.totalWords,
    content: book.pages[clampedPage],
    chapters: book.chapters,
  });
});

async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const useBundledDist =
    process.env.SERVE_DIST !== 'false' && fs.existsSync(distIndex);

  if (useBundledDist) {
    // Serve prebuilt assets gzip-compressed (cached in memory per file) so initial load drops from ~4.1MB JS to ~900KB
    const gzipCache = new Map<string, { gz: Buffer; mtimeMs: number; mime: string }>();
    const COMPRESSIBLE_MIME: Record<string, string> = {
      '.js': 'application/javascript; charset=UTF-8',
      '.css': 'text/css; charset=UTF-8',
      '.html': 'text/html; charset=UTF-8',
      '.json': 'application/json; charset=UTF-8',
      '.svg': 'image/svg+xml',
      '.hdr': 'application/octet-stream',
    };
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      const acceptEnc = String(req.headers['accept-encoding'] || '');
      if (!acceptEnc.includes('gzip')) {
        next();
        return;
      }
      const relPath = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
      const fullPath = path.resolve(distDir, relPath);
      if (!fullPath.startsWith(distDir + path.sep) && fullPath !== distIndex) {
        next();
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      const mime = COMPRESSIBLE_MIME[ext];
      if (!mime || !fs.existsSync(fullPath)) {
        next();
        return;
      }
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) {
          next();
          return;
        }
        let entry = gzipCache.get(fullPath);
        if (!entry || entry.mtimeMs !== stat.mtimeMs) {
          const raw = fs.readFileSync(fullPath);
          entry = { gz: zlib.gzipSync(raw, { level: 6 }), mtimeMs: stat.mtimeMs, mime };
          if (gzipCache.size > 40) gzipCache.clear();
          gzipCache.set(fullPath, entry);
        }
        const isImmutable =
          fullPath.includes(`${path.sep}assets${path.sep}`) &&
          !fullPath.includes(`${path.sep}aistudio${path.sep}`);
        res.setHeader('Content-Type', entry.mime);
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Cache-Control', isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache');
        res.setHeader('Content-Length', String(entry.gz.length));
        res.send(entry.gz);
      } catch {
        next();
      }
    });

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes(`${path.sep}aistudio${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
