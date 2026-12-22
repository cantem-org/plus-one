// Serves the game and its link preview from memory, and nothing else. bun server.js  (port 8080)
const zlib = require('node:zlib'), fs = require('node:fs'), dir = import.meta.dir, file = dir + '/plus-one.html', SITE = process.env.SITE || '', card = await Bun.file(dir + '/card.jpg').bytes();
const meta = `<meta property="og:title" content="plus one"><meta property="og:description" content="One button. About ten minutes. Best with sound and a mouse."><meta property="og:type" content="website">` + (SITE ? `<meta property="og:url" content="${SITE}/"><meta property="og:image" content="${SITE}/card.jpg"><meta name="twitter:card" content="summary_large_image">` : '');
let plain, gz, br, tag, seen = 0, asked = 0;
// a new page is picked up by itself: looks at the file at most once a second, and ignores one that is only half written
function load() {
  const now = Date.now(); if (now - asked < 1000) return; asked = now;
  try { const m = fs.statSync(file).mtimeMs; if (m === seen) return; const page = fs.readFileSync(file, 'utf8'); if (!page.trimEnd().endsWith('</html>')) return; seen = m;
    const html = page.replace('</title>', () => '</title>' + meta); plain = new TextEncoder().encode(html); gz = Bun.gzipSync(plain, { level: 9 }); br = zlib.brotliCompressSync(plain); tag = `"${Bun.hash(html).toString(36)}"`; console.log('page loaded:', plain.length, 'bytes,', br.length, 'compressed'); } catch (e) { console.error('page not loaded:', e.message); }
}
load(); if (!plain) process.exit(1);
const safe = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }, csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'";
Bun.serve({ port: 8080, hostname: '0.0.0.0', fetch(q) {
  const p = new URL(q.url).pathname; if (q.method !== 'GET' && q.method !== 'HEAD') return new Response('no', { status: 405, headers: safe });
  if (p === '/card.jpg') return new Response(card, { headers: { ...safe, 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
  if (p !== '/') return new Response('nothing here', { status: 404, headers: safe }); load();
  const e = q.headers.get('accept-encoding') || '', enc = /\bbr\b/.test(e) ? 'br' : /\bgzip\b/.test(e) ? 'gzip' : '', h = { ...safe, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: tag, vary: 'accept-encoding', 'content-security-policy': csp };
  if (q.headers.get('if-none-match')?.includes(tag)) return new Response(null, { status: 304, headers: h }); if (enc) h['content-encoding'] = enc;
  return new Response(enc === 'br' ? br : enc ? gz : plain, { headers: h });
} });
console.log('plus one on :8080');
process.on('SIGTERM', () => process.exit(0));
