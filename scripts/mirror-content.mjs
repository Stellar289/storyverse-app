// Copies covers and popular public-domain books from Project Gutenberg into files that the workflow uploads to
// this repo's "content" release. The app then loads them from GitHub (free, fast, always on) before trying
// Gutenberg or its mirrors. Only public-domain books from the catalogue are copied.
import fs from 'node:fs';

const catalog = JSON.parse(fs.readFileSync('assets/catalog.json', 'utf8')).b;
const MAX_BOOKS = Number(process.env.MAX_BOOKS || 400);
const BUDGET_MIN = Number(process.env.BUDGET_MIN || 40);
const started = Date.now();
const over = () => Date.now() - started > BUDGET_MIN * 60000;

let mirror = { base: '', covers: [], books: [] };
try { mirror = JSON.parse(fs.readFileSync('assets/mirror.json', 'utf8')); } catch { /* first run */ }
const repo = process.env.GITHUB_REPOSITORY || 'Stellar289/storyverse-app';
mirror.base = `https://github.com/${repo}/releases/download/content`;
mirror.coverBase = `https://github.com/${repo}/releases/download/covers`;
const haveCover = new Set(mirror.covers);
const haveBook = new Set(mirror.books);

fs.mkdirSync('out', { recursive: true });
const UA = { 'User-Agent': 'StoryVerse content mirror (+https://github.com/' + repo + ')' };

let logged = 0;
async function get(url, tries = 2) {
  for (let i = 0; i < tries; i++) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 60000);
      const res = await fetch(url, { headers: UA, signal: ctl.signal, redirect: 'follow' });
      clearTimeout(timer);
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (logged++ < 12) console.log(`HTTP ${res.status} for ${url}`);
      if (res.status === 404) return null;
    } catch (e) { if (logged++ < 12) console.log(`ERR ${e.message} for ${url}`); }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}

const isJpeg = (b) => b && b.length > 2000 && b[0] === 0xff && b[1] === 0xd8;
const isZip = (b) => b && b.length > 5000 && b[0] === 0x50 && b[1] === 0x4b;

const byId = new Map(catalog.map((r) => [r[0], r]));
const clean = (t) => t.split(/[:;(]/)[0].replace(/\s+/g, ' ').trim();
const person = (a) => (a.includes(',') ? a.split(',').reverse().map((x) => x.trim()).join(' ') : a).replace(/\s*\(.*?\)/g, '').trim();
let gutenbergRefuses = false, gFails = 0, gOk = 0, wait = Promise.resolve();
const slow = () => { const w = wait.then(() => new Promise((r) => setTimeout(r, 600))); wait = w; return w; };

// Gutenberg's cover files often answer 503 to automated requests, so Open Library (free, open) is the fallback.
async function openLibrary(id) {
  const row = byId.get(id);
  if (!row) return null;
  const title = clean(row[1]);
  const author = person(row[2] || '');
  await slow();
  const q = new URLSearchParams({ title, limit: '3', fields: 'cover_i,author_name,title' });
  if (author && !/unknown|anonymous/i.test(author)) q.set('author', author);
  const res = await get(`https://openlibrary.org/search.json?${q}`, 2);
  if (!res) return null;
  let j;
  try { j = JSON.parse(res.toString('utf8')); } catch { return null; }
  const hit = (j.docs || []).find((d) => d.cover_i);
  if (!hit) return null;
  return get(`https://covers.openlibrary.org/b/id/${hit.cover_i}-M.jpg?default=false`, 2);
}

async function cover(id) {
  let b = null;
  if (!gutenbergRefuses) {
    b = await get(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`, 1);
    if (isJpeg(b)) gOk++; else { gFails++; b = null; if (gFails > 12 && gOk === 0) { gutenbergRefuses = true; console.log('Gutenberg covers refused, using Open Library'); } }
  }
  if (!b) b = await openLibrary(id);
  if (!isJpeg(b)) return false;
  fs.writeFileSync(`out/c${id}.jpg`, b);
  haveCover.add(id);
  return true;
}

async function book(id) {
  for (const url of [
    `https://www.gutenberg.org/ebooks/${id}.epub.noimages`,
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.epub`,
    `https://gutenberg.pglaf.org/cache/epub/${id}/pg${id}.epub`,
  ]) {
    const b = await get(url);
    if (isZip(b)) {
      fs.writeFileSync(`out/b${id}.epub`, b);
      haveBook.add(id);
      return true;
    }
  }
  return false;
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length && !over()) await fn(items[i++]);
  }));
}

const ids = catalog.map((r) => r[0]);
const needCovers = ids.filter((id) => !haveCover.has(id));
const needBooks = ids.slice(0, MAX_BOOKS).filter((id) => !haveBook.has(id));
console.log(`covers to fetch: ${needCovers.length}, books to fetch: ${needBooks.length}`);

await pool(needCovers, 3, cover);
console.log(`covers done, total mirrored: ${haveCover.size}`);
await pool(needBooks, 3, book);
console.log(`books done, total mirrored: ${haveBook.size}`);

mirror.covers = [...haveCover].sort((a, b) => a - b);
mirror.books = [...haveBook].sort((a, b) => a - b);
fs.writeFileSync('assets/mirror.json', JSON.stringify(mirror));
const files = fs.readdirSync('out').length;
console.log(`new files to upload: ${files}`);
if (!mirror.covers.length && !mirror.books.length) process.exit(1);
