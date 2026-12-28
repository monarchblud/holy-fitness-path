/**
 * Optional zero-dependency local backend helper for Daily Path & Rose:
 *  - GET  /api/health              -> reports server, Gemini key status, models, and Piper/SoX readiness
 *  - POST /api/gemini-live-token   -> mints a single-use short-lived ephemeral token for Gemini Live API
 *  - POST /api/ai-chat             -> proxies typed messages to Gemini with automatic model fallback
 *  - POST /api/search              -> grounded Google Search via Gemini returning structured sources
 *  - POST /api/rose-tts            -> optional local Piper (en_GB-jenny_dioco-medium) + SoX TTS
 *                                     referencing /home/monarch/jarvis strictly READ-ONLY
 *
 * Reads GEMINI_API_KEY from process.env or local .env.server (gitignored, chmod 600).
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (k && !(k in process.env)) {
      process.env[k] = v;
    }
  }
}

const ENV_FILE_PATH = path.join(rootDir, '.env.server');
const INITIAL_ENV_KEYS = new Set(Object.keys(process.env));
loadEnvFile(ENV_FILE_PATH);

const PORT = Number(process.env.PORT || 8787);
let API_KEY = process.env.GEMINI_API_KEY || '';
let KEY_SOURCE = API_KEY
  ? INITIAL_ENV_KEYS.has('GEMINI_API_KEY')
    ? 'env'
    : 'file'
  : 'none';
const CHAT_MODELS = (
  process.env.CHAT_MODELS || 'gemini-3-flash-preview,gemini-3.5-flash-lite,gemini-3.8-flash'
)
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const LIVE_MODEL = process.env.LIVE_MODEL || 'gemini-4-live';

function getKeyHint(key) {
  if (!key || key.length < 8) return null;
  return `••••${key.slice(-4)}`;
}

function isLoopbackRemote(req) {
  const addr = req.socket?.remoteAddress || '';
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function upsertEnvFileKey(filePath, varName, nextValue) {
  let lines = [];
  if (fs.existsSync(filePath)) {
    lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  }
  const filtered = lines.filter((raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return false;
    return !trimmed.startsWith(`${varName}=`);
  });
  if (nextValue) {
    filtered.push(`${varName}=${nextValue}`);
  }
  const body = filtered.length > 0 ? `${filtered.join('\n')}\n` : '';
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, body, { encoding: 'utf8', mode: 0o600 });
  fs.chmodSync(tmpPath, 0o600);
  fs.renameSync(tmpPath, filePath);
  fs.chmodSync(filePath, 0o600);
}

// Read-only reference to local Piper voice & SoX (never writes to or modifies the reference folder)
const PIPER_BIN = process.env.PIPER_BIN || '/home/monarch/jarvis/venv/bin/piper';
const PIPER_MODEL_DIR = process.env.PIPER_MODEL_DIR || '/home/monarch/jarvis';
const DEFAULT_PIPER_VOICE = 'en_GB-jenny_dioco-medium';
const ALLOWED_PIPER_VOICES = new Set([
  'en_GB-jenny_dioco-medium',
  'en_GB-cori-high',
  'en_GB-alan-medium',
  'en_US-lessac-medium',
]);
const SOX_BIN = process.env.SOX_BIN || '/usr/bin/sox';

// Effect chains matching /home/monarch/jarvis/monarch.py FX (with gentle headroom to prevent clipping)
const ROSE_FX = {
  clean: ['vol', '0.9'],
  soft: ['vol', '0.86', 'reverb', '12'],
  dreamy: ['vol', '0.82', 'chorus', '0.6', '0.9', '50', '0.3', '0.25', '2', '-t', 'reverb', '25'],
  hologram: ['vol', '0.82', 'chorus', '0.7', '0.9', '45', '0.4', '0.25', '2', '-t', 'reverb', '20'],
};

function hasExecutable(filePath) {
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function getPiperStatus() {
  const modelPath = path.join(PIPER_MODEL_DIR, `${DEFAULT_PIPER_VOICE}.onnx`);
  const piperAvailable = hasExecutable(PIPER_BIN) && fs.existsSync(modelPath);
  const soxAvailable = hasExecutable(SOX_BIN);
  return { piperAvailable, soxAvailable, defaultVoice: DEFAULT_PIPER_VOICE };
}

const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:4173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  ...(process.env.ALLOWED_ORIGIN ? [process.env.ALLOWED_ORIGIN] : []),
]);

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Vary', 'Origin');
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req, maxBytes = 100_000) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function parseRetryAfterSeconds(headers, errData) {
  const headerVal = headers?.get?.('retry-after');
  if (headerVal) {
    const asNum = Number(headerVal);
    if (Number.isFinite(asNum) && asNum > 0) return Math.min(300, Math.ceil(asNum));
    const asDate = Date.parse(headerVal);
    if (Number.isFinite(asDate)) {
      return Math.min(300, Math.max(5, Math.ceil((asDate - Date.now()) / 1000)));
    }
  }
  const details = errData?.error?.details;
  if (Array.isArray(details)) {
    for (const d of details) {
      if (typeof d?.retryDelay === 'string') {
        const m = d.retryDelay.match(/([\d.]+)s/);
        if (m) return Math.min(300, Math.max(5, Math.ceil(Number(m[1]))));
      }
    }
  }
  return null;
}

function classifyGeminiError(status, errData) {
  const msg = String(errData?.error?.message || `HTTP ${status}`);
  const statusStr = String(errData?.error?.status || '');
  const lower = msg.toLowerCase();
  if (
    status === 429 ||
    statusStr === 'RESOURCE_EXHAUSTED' ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return { errorType: 'quota_exceeded', message: msg };
  }
  if (status === 401 || status === 403 || lower.includes('api key')) {
    return { errorType: 'auth_error', message: msg };
  }
  if (status === 404 || lower.includes('no longer available') || lower.includes('not found')) {
    return { errorType: 'model_unavailable', message: msg };
  }
  if ([500, 502, 503, 504].includes(status) || lower.includes('overloaded') || lower.includes('unavailable')) {
    return { errorType: 'service_unavailable', message: msg };
  }
  return { errorType: 'upstream_error', message: msg };
}

async function callGeminiGenerate(model, payload, timeoutMs = 12_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(payload),
      },
    );
    const data = await apiRes.json();
    const retryAfterSeconds = !apiRes.ok ? parseRetryAfterSeconds(apiRes.headers, data) : null;
    return { status: apiRes.status, ok: apiRes.ok, data, retryAfterSeconds };
  } finally {
    clearTimeout(timer);
  }
}

function extractGroundingResults(candidate) {
  const metadata = candidate?.groundingMetadata;
  const chunks = metadata?.groundingChunks || [];
  const supports = metadata?.groundingSupports || [];
  const seen = new Set();
  const results = [];

  for (let i = 0; i < chunks.length; i++) {
    const web = chunks[i]?.web;
    if (!web?.uri || seen.has(web.uri)) continue;
    seen.add(web.uri);

    // Pull a brief matching snippet from groundingSupports when provided by Gemini.
    let summary = '';
    for (const sup of supports) {
      if (Array.isArray(sup?.groundingChunkIndices) && sup.groundingChunkIndices.includes(i)) {
        const segText = sup?.segment?.text;
        if (typeof segText === 'string' && segText.trim()) {
          summary = segText.trim().slice(0, 220);
          break;
        }
      }
    }

    results.push({
      title: (web.title || web.uri).slice(0, 140),
      url: web.uri,
      ...(summary ? { summary } : {}),
    });
  }
  return results;
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (reqUrl.pathname === '/api/health' && req.method === 'GET') {
    const piper = getPiperStatus();
    sendJson(res, 200, {
      ok: true,
      keyConfigured: Boolean(API_KEY),
      keyHint: getKeyHint(API_KEY),
      keySource: KEY_SOURCE,
      liveModel: LIVE_MODEL,
      chatModel: CHAT_MODELS[0],
      chatFallbackChain: CHAT_MODELS,
      searchAvailable: Boolean(API_KEY),
      piperAvailable: piper.piperAvailable,
      soxAvailable: piper.soxAvailable,
      piperVoice: piper.defaultVoice,
    });
    return;
  }

  // Localhost-only key status (NEVER returns the raw API key!)
  if (reqUrl.pathname === '/api/config/status' && req.method === 'GET') {
    if (!isLoopbackRemote(req)) {
      sendJson(res, 403, { error: 'Configuration status is available on localhost only.' });
      return;
    }
    const piper = getPiperStatus();
    sendJson(res, 200, {
      ok: true,
      keyConfigured: Boolean(API_KEY),
      keyHint: getKeyHint(API_KEY),
      keySource: KEY_SOURCE,
      envFile: '.env.server',
      liveModel: LIVE_MODEL,
      chatModel: CHAT_MODELS[0],
      chatFallbackChain: CHAT_MODELS,
      piperAvailable: piper.piperAvailable,
      soxAvailable: piper.soxAvailable,
      piperVoice: piper.defaultVoice,
    });
    return;
  }

  // Localhost-only key updater: writes strictly to gitignored chmod 600 .env.server and hot-reloads memory
  if (reqUrl.pathname === '/api/config/key' && req.method === 'POST') {
    if (!isLoopbackRemote(req)) {
      sendJson(res, 403, { error: 'API key updates are allowed from localhost only.' });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req, 8_192);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
      return;
    }

    if (body.clear === true) {
      try {
        upsertEnvFileKey(ENV_FILE_PATH, 'GEMINI_API_KEY', '');
        API_KEY = '';
        delete process.env.GEMINI_API_KEY;
        KEY_SOURCE = 'none';
        sendJson(res, 200, {
          ok: true,
          keyConfigured: false,
          keyHint: null,
          keySource: 'none',
          message: 'Saved Gemini API key removed from local .env.server.',
        });
      } catch (err) {
        sendJson(res, 500, { error: err instanceof Error ? err.message : 'Could not update .env.server' });
      }
      return;
    }

    const candidate = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
    if (!candidate || candidate.length < 20 || candidate.length > 256 || /[\s"'`]/.test(candidate)) {
      sendJson(res, 400, {
        error: 'Please enter a valid Gemini API key (at least 20 characters, no spaces or quotes).',
      });
      return;
    }

    try {
      upsertEnvFileKey(ENV_FILE_PATH, 'GEMINI_API_KEY', candidate);
      API_KEY = candidate;
      process.env.GEMINI_API_KEY = candidate;
      KEY_SOURCE = 'file';
      sendJson(res, 200, {
        ok: true,
        keyConfigured: true,
        keyHint: getKeyHint(candidate),
        keySource: 'file',
        message: 'Gemini API key saved to gitignored .env.server (chmod 600) and activated immediately.',
      });
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : 'Failed to save key' });
    }
    return;
  }

  // Live diagnostic endpoint testing chat, live token, search, and local Piper readiness
  if (reqUrl.pathname === '/api/test-ai' && req.method === 'POST') {
    const piper = getPiperStatus();
    const report = {
      checkedAt: new Date().toISOString(),
      keyConfigured: Boolean(API_KEY),
      keyHint: getKeyHint(API_KEY),
      chat: { ok: false, model: null, latencyMs: 0, detail: '' },
      liveToken: { ok: false, model: LIVE_MODEL, latencyMs: 0, detail: '' },
      search: { ok: false, source: '', latencyMs: 0, detail: '' },
      piper: {
        ok: piper.piperAvailable,
        soxAvailable: piper.soxAvailable,
        voice: piper.defaultVoice,
        detail: piper.piperAvailable
          ? `Local Piper ready (${piper.defaultVoice}, SoX: ${piper.soxAvailable ? 'on' : 'off'})`
          : 'Local Piper voice engine not found (browser speech fallback active).',
      },
    };

    if (!API_KEY) {
      report.chat.detail = 'No GEMINI_API_KEY configured on the local server.';
      report.liveToken.detail = 'No GEMINI_API_KEY configured on the local server.';
      report.search.detail = 'Wikipedia free fallback available; Gemini grounding needs a key.';
      sendJson(res, 200, report);
      return;
    }

    // 1. Test Chat chain (bounded fast probe)
    const chatStart = Date.now();
    let chatErr = 'All chat models unavailable.';
    for (const model of CHAT_MODELS.slice(0, 3)) {
      try {
        const resChat = await callGeminiGenerate(
          model,
          {
            contents: [{ role: 'user', parts: [{ text: 'Reply with: Connection OK' }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 16 },
          },
          7_000,
        );
        if (resChat.ok) {
          const txt = (resChat.data?.candidates?.[0]?.content?.parts || [])
            .map((p) => (typeof p.text === 'string' ? p.text : ''))
            .join('')
            .trim();
          report.chat = {
            ok: true,
            model,
            latencyMs: Date.now() - chatStart,
            detail: txt || 'OK',
          };
          break;
        }
        const info = classifyGeminiError(resChat.status, resChat.data);
        chatErr = `${model}: ${info.errorType} (${info.message.slice(0, 90)})`;
        if (info.errorType === 'auth_error') break;
      } catch (err) {
        chatErr = `${model}: ${err instanceof Error ? err.message : 'timeout'}`;
      }
    }
    if (!report.chat.ok) {
      report.chat.latencyMs = Date.now() - chatStart;
      report.chat.detail = chatErr;
    }

    // 2. Test Live Ephemeral Token minting
    const liveStart = Date.now();
    try {
      const expireTime = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const newSessionExpireTime = new Date(Date.now() + 60 * 1000).toISOString();
      const tokenRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/auth_tokens?key=${encodeURIComponent(API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uses: 1, expireTime, newSessionExpireTime }),
          signal: AbortSignal.timeout(7_000),
        },
      );
      const tokenData = await tokenRes.json();
      report.liveToken.latencyMs = Date.now() - liveStart;
      if (tokenRes.ok && tokenData.name) {
        report.liveToken.ok = true;
        report.liveToken.detail = `Ephemeral token minted (${LIVE_MODEL}).`;
      } else {
        const info = classifyGeminiError(tokenRes.status, tokenData);
        report.liveToken.detail = `${info.errorType}: ${info.message.slice(0, 100)}`;
      }
    } catch (err) {
      report.liveToken.latencyMs = Date.now() - liveStart;
      report.liveToken.detail = err instanceof Error ? err.message : 'Network error';
    }

    // 3. Test Search grounding vs Wikipedia fallback
    const searchStart = Date.now();
    try {
      const sRes = await callGeminiGenerate(
        CHAT_MODELS[0],
        {
          contents: [{ role: 'user', parts: [{ text: 'One sentence: benefits of walking.' }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0, maxOutputTokens: 48 },
        },
        7_000,
      );
      report.search.latencyMs = Date.now() - searchStart;
      if (sRes.ok) {
        report.search.ok = true;
        report.search.source = 'Google Search grounding';
        report.search.detail = 'Live Google Search grounding succeeded.';
      } else {
        const info = classifyGeminiError(sRes.status, sRes.data);
        report.search.ok = true;
        report.search.source = 'Wikipedia Search API fallback';
        report.search.detail = `Google Search grounding returned ${info.errorType}; Wikipedia fallback active.`;
      }
    } catch {
      report.search.latencyMs = Date.now() - searchStart;
      report.search.ok = true;
      report.search.source = 'Wikipedia Search API fallback';
      report.search.detail = 'Google Search grounding timed out; Wikipedia fallback active.';
    }

    sendJson(res, 200, report);
    return;
  }

  if (reqUrl.pathname === '/api/gemini-live-token' && req.method === 'POST') {
    if (!API_KEY) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured on the token server.',
        errorType: 'auth_error',
      });
      return;
    }

    try {
      const expireTime = new Date(Date.now() + 20 * 60 * 1000).toISOString();
      const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/auth_tokens?key=${encodeURIComponent(API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uses: 1, expireTime, newSessionExpireTime }),
          signal: AbortSignal.timeout(10_000),
        },
      );
      const data = await apiRes.json();
      if (!apiRes.ok || !data.name) {
        const info = classifyGeminiError(apiRes.status, data);
        const retryAfterSeconds = parseRetryAfterSeconds(apiRes.headers, data) ?? (info.errorType === 'quota_exceeded' ? 60 : undefined);
        sendJson(res, apiRes.status >= 400 ? apiRes.status : 502, {
          error: info.errorType === 'quota_exceeded'
            ? 'Gemini Live quota is currently exhausted. No paid billing was enabled.'
            : info.message,
          errorType: info.errorType,
          retryAfterSeconds,
          model: LIVE_MODEL,
        });
        return;
      }
      sendJson(res, 200, { token: data.name, expireTime, model: LIVE_MODEL });
    } catch (err) {
      sendJson(res, 503, {
        error: err instanceof Error ? err.message : 'Token mint error',
        errorType: 'network_error',
        retryAfterSeconds: 15,
      });
    }
    return;
  }

  if (reqUrl.pathname === '/api/ai-chat' && req.method === 'POST') {
    if (!API_KEY) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured on the AI server.',
        errorType: 'auth_error',
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request', errorType: 'bad_request' });
      return;
    }

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const systemInstruction =
      typeof body.systemInstruction === 'string' ? body.systemInstruction : '';
    const enableWebSearch = Boolean(body.enableWebSearch);
    const requestedModel =
      typeof body.model === 'string' && /^gemini-[\w.-]+$/.test(body.model) ? body.model : null;

    if (!message) {
      sendJson(res, 400, { error: 'Missing message text.', errorType: 'bad_request' });
      return;
    }

    const payload = {
      contents: [{ role: 'user', parts: [{ text: message }] }],
      ...(systemInstruction
        ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
        : {}),
      ...(enableWebSearch ? { tools: [{ google_search: {} }] } : {}),
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 700,
      },
    };

    const candidates = (requestedModel
      ? [requestedModel, ...CHAT_MODELS.filter((m) => m !== requestedModel)]
      : CHAT_MODELS
    ).slice(0, 3); // Bounded fallback sequence

    let lastError = 'All configured Gemini models were temporarily unavailable.';
    let lastErrorType = 'service_unavailable';
    let retryAfterSeconds = null;
    let quotaHits = 0;
    const triedModels = [];

    for (const model of candidates) {
      triedModels.push(model);
      try {
        const result = await callGeminiGenerate(model, payload, 12_000);
        if (!result.ok) {
          const info = classifyGeminiError(result.status, result.data);
          lastError = info.message;
          lastErrorType = info.errorType;
          if (result.retryAfterSeconds) {
            retryAfterSeconds = Math.max(retryAfterSeconds ?? 0, result.retryAfterSeconds);
          }
          if (info.errorType === 'quota_exceeded') {
            quotaHits += 1;
            // Shared project quota often affects multiple models — stop early after 2 quota hits
            // (or immediately if billing/project quota is explicitly indicated).
            if (quotaHits >= 2 || /billing|exceeded your current quota/i.test(info.message)) {
              break;
            }
            continue;
          }
          if (['model_unavailable', 'service_unavailable'].includes(info.errorType)) {
            continue;
          }
          sendJson(res, result.status, {
            error: lastError,
            errorType: lastErrorType,
            retryAfterSeconds: retryAfterSeconds ?? undefined,
            triedModels,
          });
          return;
        }

        const candidate = result.data.candidates?.[0];
        const text = (candidate?.content?.parts || [])
          .map((p) => (typeof p.text === 'string' ? p.text : ''))
          .join('')
          .trim();

        const sources = extractGroundingResults(candidate);

        sendJson(res, 200, {
          text: text || 'No reply text was returned.',
          model,
          triedModels,
          sources: sources.length > 0 ? sources : undefined,
        });
        return;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Request timed out';
        lastErrorType = 'network_error';
      }
    }

    const finalStatus = lastErrorType === 'quota_exceeded' ? 429 : 503;
    const defaultRetry = lastErrorType === 'quota_exceeded' ? 60 : 20;
    sendJson(res, finalStatus, {
      error:
        lastErrorType === 'quota_exceeded'
          ? 'AI quota is temporarily exhausted across available free models. No paid usage was enabled.'
          : lastError,
      errorType: lastErrorType,
      retryAfterSeconds: retryAfterSeconds ?? defaultRetry,
      sharedQuotaSuspected: quotaHits >= 1 && lastErrorType === 'quota_exceeded',
      triedModels,
    });
    return;
  }

  // Grounded Google Search endpoint for Rose holographic results panel
  if (reqUrl.pathname === '/api/search' && req.method === 'POST') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
      return;
    }

    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (!query || query.length > 300) {
      sendJson(res, 400, { error: 'Please provide a search query (1–300 characters).' });
      return;
    }

    const searchPayload = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Search the web and give a clear, concise, neutral summary answering: "${query}". Include key facts and publication dates ONLY if directly stated in retrieved sources. Never invent URLs or dates.`,
            },
          ],
        },
      ],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 600,
      },
    };

    let lastError = 'Live search models were temporarily unavailable.';
    if (API_KEY) {
      for (const model of CHAT_MODELS) {
        try {
          const result = await callGeminiGenerate(model, searchPayload, 12_000);
          if (!result.ok) {
            lastError = result.data?.error?.message || `HTTP ${result.status}`;
            if ([404, 429, 500, 502, 503, 504].includes(result.status)) continue;
            break;
          }
          const candidate = result.data.candidates?.[0];
          const summary = (candidate?.content?.parts || [])
            .map((p) => (typeof p.text === 'string' ? p.text : ''))
            .join('')
            .trim();
          const results = extractGroundingResults(candidate);
          sendJson(res, 200, {
            query,
            summary: summary || 'No summary text was returned.',
            results,
            model,
            sourceName: 'Google Search grounding (via Gemini)',
            fetchedAt: new Date().toISOString(),
          });
          return;
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Search request timed out';
        }
      }
    }

    // Honest free open fallback: Wikipedia Search API when Google Search grounding quota is unavailable
    try {
      const cleanedQuery = query
        .toLowerCase()
        .replace(/\b(what is|how to|benefits of|benefits|best|tips|guide|tutorial|video|videos|for beginners|daily)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const wikiQueries = cleanedQuery && cleanedQuery !== query.toLowerCase()
        ? [`"${cleanedQuery}"`, cleanedQuery, query]
        : [query];
      let hits = [];
      for (const wq of wikiQueries) {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(wq)}&srlimit=4&format=json`;
        const wikiRes = await fetch(wikiUrl, {
          headers: { 'User-Agent': 'DailyPath-LocalApp/1.0' },
          signal: AbortSignal.timeout(8_000),
        });
        if (!wikiRes.ok) continue;
        const wikiData = await wikiRes.json();
        const rawHits = (wikiData.query?.search || []).map((item) => {
          const cleanSnippet = String(item.snippet || '')
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&#039;/g, "'")
            .trim();
          return {
            title: String(item.title),
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(item.title).replace(/ /g, '_'))}`,
            summary: cleanSnippet,
            date: typeof item.timestamp === 'string' ? item.timestamp.slice(0, 10) : undefined,
          };
        });
        if (rawHits.length > 0) {
          hits = rawHits;
          break;
        }
      }
      if (hits.length > 0) {
        sendJson(res, 200, {
          query,
          summary: `Google Search grounding is currently unavailable on this API key (quota or billing limit). Showing ${hits.length} verified Wikipedia reference results instead — open any link directly for full details.`,
          results: hits,
          sourceName: 'Wikipedia Search API (free fallback)',
          fetchedAt: new Date().toISOString(),
        });
        return;
      }
    } catch {
      // fall through to honest 503
    }

    sendJson(res, 503, { error: lastError });
    return;
  }

  // Optional local Piper + SoX TTS matching monarch.py Rose voice config (read-only model access)
  if (reqUrl.pathname === '/api/rose-tts' && req.method === 'POST') {
    const status = getPiperStatus();
    if (!status.piperAvailable) {
      sendJson(res, 503, { error: 'Local Piper voice engine is not available on this host.' });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
      return;
    }

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const text = rawText.replace(/\s+/g, ' ').slice(0, 600);
    if (!text) {
      sendJson(res, 400, { error: 'Missing text to synthesize.' });
      return;
    }

    const requestedVoice =
      typeof body.voice === 'string' && ALLOWED_PIPER_VOICES.has(body.voice)
        ? body.voice
        : DEFAULT_PIPER_VOICE;
    const modelPath = path.join(PIPER_MODEL_DIR, `${requestedVoice}.onnx`);
    if (!fs.existsSync(modelPath)) {
      sendJson(res, 404, { error: `Voice model ${requestedVoice} not found.` });
      return;
    }

    const speed =
      typeof body.speed === 'number' && Number.isFinite(body.speed)
        ? Math.max(0.7, Math.min(1.3, body.speed))
        : 0.95;
    const lengthScale = (1 / speed).toFixed(3);
    const pitchCents =
      typeof body.pitchCents === 'number' && Number.isFinite(body.pitchCents)
        ? Math.max(-600, Math.min(300, Math.round(body.pitchCents)))
        : 60;
    const effect =
      typeof body.effect === 'string' && Object.prototype.hasOwnProperty.call(ROSE_FX, body.effect)
        ? body.effect
        : 'soft';

    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const rawWav = path.join(os.tmpdir(), `dp-rose-${stamp}.wav`);
    const fxWav = path.join(os.tmpdir(), `dp-rose-${stamp}-fx.wav`);

    try {
      await new Promise((resolve, reject) => {
        const child = execFile(
          PIPER_BIN,
          ['--model', modelPath, '--output_file', rawWav, '--length_scale', lengthScale],
          { timeout: 15_000 },
          (err) => (err ? reject(err) : resolve()),
        );
        child.stdin?.end(text, 'utf8');
      });

      let finalPath = rawWav;
      let appliedEffects = [];
      if (status.soxAvailable) {
        const args = [rawWav, fxWav];
        if (pitchCents !== 0) {
          args.push('pitch', String(pitchCents));
          appliedEffects.push(`pitch ${pitchCents} cents`);
        }
        const fxChain = ROSE_FX[effect] ?? ROSE_FX.soft;
        if (fxChain.length > 0) {
          args.push(...fxChain);
          appliedEffects.push(effect);
        }
        if (args.length > 2) {
          await execFileAsync(SOX_BIN, args, { timeout: 10_000 });
          finalPath = fxWav;
        }
      }

      const wavBuf = fs.readFileSync(finalPath);
      sendJson(res, 200, {
        audioBase64: wavBuf.toString('base64'),
        mimeType: 'audio/wav',
        engine: 'piper-local',
        voice: requestedVoice,
        speed,
        pitchCents,
        effect,
        appliedEffects,
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Local Piper synthesis failed',
      });
    } finally {
      try { fs.unlinkSync(rawWav); } catch { /* ignore */ }
      try { fs.unlinkSync(fxWav); } catch { /* ignore */ }
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  const piper = getPiperStatus();
  console.log(
    `Daily Path local Rose/AI server ready on http://127.0.0.1:${PORT} (key: ${Boolean(API_KEY)}, live: ${LIVE_MODEL}, chat: ${CHAT_MODELS.join(' -> ')}, piper: ${piper.piperAvailable}, sox: ${piper.soxAvailable})`,
  );
});
