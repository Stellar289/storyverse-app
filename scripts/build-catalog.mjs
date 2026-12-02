// Builds assets/catalog.json: the most popular public domain English books, bundled into the app
// so that browsing, genres and search work instantly and offline. Runs on GitHub (see update-catalog.yml).
import { writeFileSync } from 'node:fs';

const UA = 'StoryVerse-catalog-builder/1.0 (+https://github.com/Stellar289/storyverse-app)';
const MAX_PAGES = Number(process.env.MAX_PAGES || 130); // 32 books per page
const BUDGET_MS = Number(process.env.BUDGET_MIN || 12) * 60000; // stop collecting after this long and keep what we have
const started = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, tries = 3) {
  let last = '';
  for (let t = 1; t <= tries; t++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.json();
      last = `HTTP ${res.status}`;
    } catch (e) {
      last = String(e?.message ?? e);
    }
    console.log(`  retry ${t}/${tries} for ${url} (${last})`);
    await sleep(3000 * t);
  }
  throw new Error(`Gave up on ${url}: ${last}`);
}

const clean = (s) => String(s).replace(/^Category:\s*/i, '').trim();

function slim(b) {
  const f = b.formats || {};
  const readable = f['application/epub+zip'] || Object.keys(f).some((k) => k.startsWith('text/plain'));
  if (!readable) return null;
  const subjects = [...new Set((b.subjects || []).map((s) => s.split(' -- ')[0].trim()))].slice(0, 4);
  const shelves = (b.bookshelves || []).map(clean).slice(0, 3);
  return [b.id, String(b.title).trim(), b.authors?.[0]?.name ?? '', b.download_count ?? 0, subjects, shelves, b.summaries?.[0] ? String(b.summaries[0]).replace(/\(This is an automatically generated summary\.?\)/i, '').trim().slice(0, 400) : ''];
}

async function fromGutendex() {
  const out = [];
  let url = 'https://gutendex.com/books/?languages=en&copyright=false';
  let failures = 0;
  for (let page = 1; page <= MAX_PAGES && url; page++) {
    if (Date.now() - started > BUDGET_MS) { console.log('Time budget used up, keeping what we have.'); break; }
    try {
      const j = await getJson(url);
      for (const b of j.results) {
        const s = slim(b);
        if (s) out.push(s);
      }
      url = j.next ? j.next.replace(/^http:/, 'https:') : null;
      failures = 0;
      if (page % 5 === 0) console.log(`page ${page}: ${out.length} books after ${Math.round((Date.now() - started) / 1000)} s`);
    } catch (e) {
      console.log(String(e.message));
      if (++failures >= 2) break; // keep what we have
      await sleep(5000);
    }
    await sleep(300);
  }
  return out;
}

// Fallback when Gutendex is down: the official Project Gutenberg catalogue file (no popularity data).
function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  return rows;
}

async function fromCsv() {
  const res = await fetch('https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(180000) });
  if (!res.ok) throw new Error(`catalog csv HTTP ${res.status}`);
  const rows = parseCsv(await res.text());
  const head = rows[0];
  const col = (n) => head.indexOf(n);
  const [iId, iType, iTitle, iLang, iAuth, iSubj, iShelf] = ['Text#', 'Type', 'Title', 'Language', 'Authors', 'Subjects', 'Bookshelves'].map(col);
  const out = [];
  for (const r of rows.slice(1)) {
    if (r[iType] !== 'Text' || r[iLang] !== 'en') continue;
    const author = (r[iAuth] || '').split(';')[0].replace(/,\s*\d{3,4}-.*$/, '').trim();
    out.push([Number(r[iId]), r[iTitle].replace(/\s+/g, ' ').trim(), author, 0,
      (r[iSubj] || '').split(';').map((s) => s.split(' -- ')[0].trim()).filter(Boolean).slice(0, 4),
      (r[iShelf] || '').split(';').map(clean).filter(Boolean).slice(0, 3), '']);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, 4000);
}

let books = await fromGutendex();
console.log(`Gutendex gave ${books.length} books`);
if (books.length < 300) {
  console.log('Too few, trying the Project Gutenberg catalogue file…');
  try { books = await fromCsv(); console.log(`CSV gave ${books.length} books`); } catch (e) { console.log(String(e.message)); }
}
if (books.length < 100) { console.error('No usable catalogue was built.'); process.exit(1); }

const seen = new Set();
books = books.filter((b) => (seen.has(b[0]) ? false : (seen.add(b[0]), true)));
writeFileSync('assets/catalog.json', JSON.stringify({ v: 1, built: new Date().toISOString().slice(0, 10), b: books }));
console.log(`Wrote assets/catalog.json with ${books.length} books`);
