// hymns-upload — lets the app's Admin page put a recording into the audio bucket
// ════════════════════════════════════════════════════════════════════════════
//
// The Hymns app (index.html → About → Admin, or …/Hymns/#admin) sends an mp3
// here; this Worker writes it into the R2 bucket behind audio.fbckjv.app, in
// the telegram/ folder, where the app's "IFB Specials" listing picks it up.
// It is the only thing that can write to the bucket, and it can only ever
// write into telegram/.
//
// SETUP (Cloudflare dashboard, about 10 minutes)
//   1. Workers & Pages → Create → Worker → name it  hymns-upload
//      → Edit code → paste this whole file → Deploy.
//   2. Settings → Bindings → Add → R2 bucket
//        Variable name: BUCKET   Bucket: the one behind audio.fbckjv.app
//   3. Settings → Bindings → Add → KV namespace   (for the wrong-passcode limit)
//        Create a namespace called hymns-upload-fails, then
//        Variable name: FAILS    Namespace: hymns-upload-fails
//   4. Settings → Variables and Secrets → Add
//        UPLOAD_PASSCODE  type Secret  — a long passcode (5+ words is good).
//                         Changing it here locks out every phone that has the
//                         old one until the new one is typed in.
//        ALLOW_ORIGIN     type Text    — https://fbckjv.app
//                         (the address the app is opened from; several may be
//                         given, separated by commas)
//   5. The app uses the Worker's own *.workers.dev address (UPLOAD_URL in
//      index.html). To use a custom domain instead, add it under Settings →
//      Domains & Routes and change UPLOAD_URL to match.
//   6. Open the app → About → Admin → enter the passcode → upload a short test
//      mp3 → check it plays under IFB Specials → delete the test file in R2.
//
// ROUTES (all answer CORS only to ALLOW_ORIGIN)
//   OPTIONS *                  preflight
//   POST /check  {filename}    → {exists}. Needs the passcode, so the page also
//                                uses it to test a passcode when it is typed in.
//   PUT  /upload?filename=…    body = the audio. Needs the passcode.
//                                409 if the file is already there, unless
//                                &replace=1 (sent only after the admin confirms).
//   Passcode: header  Authorization: Bearer <passcode>
//
// WRONG-PASSCODE LIMIT
//   5 wrong passcodes from one IP within 15 minutes → 429 for the rest of that
//   window. Counted in the FAILS KV namespace. If FAILS isn't bound, the count
//   is kept in the Worker's memory instead, which is weaker (it resets whenever
//   Cloudflare starts a fresh copy), and a warning is logged.
//
// LOGS (Workers → hymns-upload → Logs) say what happened and why, never the
// passcode or the file's contents.

const ALLOWED_PREFIX = 'telegram/';          // the only folder this can write to
const PUBLIC_BASE = 'https://audio.fbckjv.app/';
const MAX_BYTES = 95 * 1024 * 1024;          // free-plan request bodies stop at 100 MB
const FAIL_LIMIT = 5;
const FAIL_WINDOW_S = 15 * 60;
const memFails = new Map();                  // fallback when FAILS isn't bound

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const reply = (status, body) => new Response(JSON.stringify(body), {
      status, headers: { ...cors, 'Content-Type': 'application/json' },
    });
    const url = new URL(request.url);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';

    if (!env.BUCKET || !env.UPLOAD_PASSCODE) {
      console.log('refused: Worker not set up (BUCKET or UPLOAD_PASSCODE missing)');
      return reply(503, { error: 'not-set-up' });
    }
    if (!cors['Access-Control-Allow-Origin']) {
      console.log('refused: origin not allowed', request.headers.get('Origin') || '(none)');
      return reply(403, { error: 'origin' });
    }

    const route = request.method + ' ' + url.pathname.replace(/\/+$/, '');
    if (route !== 'POST /check' && route !== 'PUT /upload') return reply(404, { error: 'not-found' });

    // Passcode (and the wrong-passcode limit)
    if (await failCount(env, ip) >= FAIL_LIMIT) {
      console.log('refused: too many wrong passcodes', ip);
      return reply(429, { error: 'too-many' });
    }
    const auth = request.headers.get('Authorization') || '';
    const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!given || !(await sameSecret(given, env.UPLOAD_PASSCODE))) {
      await addFail(env, ip);
      console.log('refused: wrong passcode', ip, route);
      return reply(401, { error: 'passcode' });
    }

    if (route === 'POST /check') {
      let filename = '';
      try { filename = String((await request.json()).filename || ''); } catch (e) {}
      if (!filename) return reply(200, { exists: false }); // a bare passcode test
      if (!goodName(filename)) return reply(400, { error: 'filename' });
      const head = await env.BUCKET.head(ALLOWED_PREFIX + filename);
      return reply(200, { exists: !!head });
    }

    // PUT /upload
    const filename = url.searchParams.get('filename') || '';
    if (!goodName(filename)) {
      console.log('refused: bad file name', JSON.stringify(filename.slice(0, 220)));
      return reply(400, { error: 'filename' });
    }
    const contentType = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('audio/')) {
      console.log('refused: not audio', contentType || '(no type)', filename);
      return reply(415, { error: 'type' });
    }
    const size = parseInt(request.headers.get('Content-Length') || '', 10);
    if (!(size > 0)) {
      console.log('refused: no Content-Length', filename);
      return reply(411, { error: 'length' });
    }
    if (size > MAX_BYTES) {
      console.log('refused: too large', size, filename);
      return reply(413, { error: 'too-large' });
    }
    const key = ALLOWED_PREFIX + filename; // never a folder from the request
    const replace = url.searchParams.get('replace') === '1';
    if (!replace && await env.BUCKET.head(key)) {
      console.log('refused: already there', key);
      return reply(409, { error: 'exists' });
    }
    await env.BUCKET.put(key, request.body, { httpMetadata: { contentType } });
    console.log(replace ? 'replaced' : 'uploaded', key, size + ' bytes', ip);
    return reply(200, { ok: true, url: PUBLIC_BASE + key });
  },
};

// A plain file name: no folders, no "..", an audio extension, 200 characters at most
function goodName(name) {
  return typeof name === 'string' && name.length > 4 && name.length <= 200
    && !/[\/\\]/.test(name) && !name.includes('..') && !/[\x00-\x1f]/.test(name)
    && name.trim() === name && /\.(mp3|m4a|ogg)$/i.test(name);
}

function corsHeaders(request, env) {
  const allowed = String(env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = request.headers.get('Origin') || '';
  const h = {
    'Access-Control-Allow-Methods': 'POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

// Constant-time comparison: hash both, then compare the hashes byte by byte
async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const ua = new Uint8Array(x), ub = new Uint8Array(y);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(ua, ub);
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

async function failCount(env, ip) {
  if (env.FAILS) return parseInt(await env.FAILS.get('fail:' + ip) || '0', 10);
  const e = memFails.get(ip);
  return e && e.until > Date.now() ? e.n : 0;
}
async function addFail(env, ip) {
  if (env.FAILS) {
    const n = (await failCount(env, ip)) + 1;
    await env.FAILS.put('fail:' + ip, String(n), { expirationTtl: FAIL_WINDOW_S });
    return;
  }
  console.log('warning: FAILS KV not bound; counting wrong passcodes in memory only');
  const e = memFails.get(ip);
  if (e && e.until > Date.now()) e.n++;
  else memFails.set(ip, { n: 1, until: Date.now() + FAIL_WINDOW_S * 1000 });
}
