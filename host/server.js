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
const safe = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }, csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'";
// Anonymous totals per day in data/count.json. The page to read them is /count?KEY, and only exists when KEY is set
const KEY = process.env.KEY || '', book = (process.env.DATA || dir + '/data') + '/count.json', STEPS = ['open', 'press', 'end', 'yes', 'no'];
const read = () => { try { return JSON.parse(fs.readFileSync(book, 'utf8')); } catch { return {}; } };
function count(step) { try { const b = read(), day = new Date().toISOString().slice(0, 10); (b[day] ||= {})[step] = (b[day][step] || 0) + 1; fs.mkdirSync(book.replace(/\/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(book + '.new', JSON.stringify(b)); fs.renameSync(book + '.new', book); } catch (e) { console.error('not counted:', e.message); } }
function countPage() {
  const b = read(), days = Object.keys(b).sort().reverse(), sum = k => days.reduce((n, d) => n + (b[d][k] || 0), 0), row = (h, f, t = 'td') => `<tr><th>${h}</th>${STEPS.map(k => `<${t}>${f(k)}</${t}>`).join('')}</tr>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>plus one, count</title><style>body{background:#0c0e11;color:#eef2f7;font:16px system-ui;padding:32px;font-variant-numeric:tabular-nums}table{border-collapse:collapse}th,td{padding:8px 18px 8px 0;text-align:right;font-weight:400}th:first-child{text-align:left;color:#8b96a3}thead th{color:#8b96a3}.all td{font-size:26px}p{color:#8b96a3}</style><table><thead><tr><th></th><th>opened</th><th>pressed</th><th>finished</th><th>stop asking</th><th>keep asking</th></tr></thead><tbody class="all">${row('all', sum)}</tbody><tbody>${days.map(d => row(d, k => b[d][k] || 0)).join('')}</tbody></table><p>Browsers, not people. Each one counts once per column, with its first answer. Days are UTC.</p></html>`;
}
Bun.serve({ port: 8080, hostname: '0.0.0.0', fetch(q) {
  const u = new URL(q.url), p = u.pathname, ask = u.search.slice(1);
  if (p === '/n' && q.method === 'POST') { if (!STEPS.includes(ask) || q.headers.get('sec-fetch-site') !== 'same-origin') return new Response('no', { status: 400, headers: safe }); count(ask); return new Response(null, { status: 204, headers: safe }); }
  if (p === '/count' && KEY && ask === KEY) return new Response(countPage(), { headers: { ...safe, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
  if (q.method !== 'GET' && q.method !== 'HEAD') return new Response('no', { status: 405, headers: safe });
  if (p === '/card.jpg') return new Response(card, { headers: { ...safe, 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
  if (p !== '/') return new Response('nothing here', { status: 404, headers: safe }); load();
  const e = q.headers.get('accept-encoding') || '', enc = /\bbr\b/.test(e) ? 'br' : /\bgzip\b/.test(e) ? 'gzip' : '', h = { ...safe, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', etag: tag, vary: 'accept-encoding', 'content-security-policy': csp };
  if (q.headers.get('if-none-match')?.includes(tag)) return new Response(null, { status: 304, headers: h }); if (enc) h['content-encoding'] = enc;
  return new Response(enc === 'br' ? br : enc ? gz : plain, { headers: h });
} });
console.log('plus one on :8080');
process.on('SIGTERM', () => process.exit(0));
