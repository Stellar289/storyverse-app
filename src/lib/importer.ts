import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { Book, Chapter, guessCategory } from './store';
import { coverColors } from '../theme';
import { openPdf } from './pdf';

export type Cover = { b64: string; ext: string };
export type Parsed = { title: string; author: string; chapters: Chapter[]; cover?: Cover };

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: ', ', ndash: '-', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
};

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

const clean = (s: string) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function attr(tag: string, name: string): string {
  const m = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag);
  return m ? m[1] : '';
}

// ---------- TXT ----------

function paragraphs(block: string): string[] {
  return block
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

function parseTxt(raw: string, fileTitle: string): Parsed {
  let text = raw.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
  let title = fileTitle;
  let author = 'Unknown author';
  const t = /^Title:\s*(.+)$/im.exec(text);
  const a = /^Author:\s*(.+)$/im.exec(text);
  if (t) title = t[1].trim();
  if (a) author = a[1].trim();

  // Project Gutenberg files wrap the book in START / END markers.
  const start = /\*\*\* ?START OF[^\n]*\n/i.exec(text);
  if (start) text = text.slice(start.index + start[0].length);
  const end = /\*\*\* ?END OF/i.exec(text);
  if (end) text = text.slice(0, end.index);

  const heading = /^[ \t]*((chapter|part|book)\s+([0-9]+|[ivxlcdm]+|[a-z-]+)\b[^\n]*)$/gim;
  const marks: { at: number; title: string; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = heading.exec(text))) {
    marks.push({ at: m.index, end: m.index + m[0].length, title: m[1].trim() });
  }

  const chapters: Chapter[] = [];
  if (marks.length >= 2) {
    const first = paragraphs(text.slice(0, marks[0].at));
    if (first.join(' ').length > 800) chapters.push({ title: 'Beginning', paras: first });
    marks.forEach((mk, i) => {
      const body = paragraphs(text.slice(mk.end, i + 1 < marks.length ? marks[i + 1].at : undefined));
      if (body.length) chapters.push({ title: mk.title, paras: body });
    });
  } else {
    // No chapter headings: cut into parts of about 5000 characters.
    let cur: string[] = [];
    let size = 0;
    for (const p of paragraphs(text)) {
      cur.push(p);
      size += p.length;
      if (size > 5000) {
        chapters.push({ title: `Part ${chapters.length + 1}`, paras: cur });
        cur = [];
        size = 0;
      }
    }
    if (cur.length) chapters.push({ title: `Part ${chapters.length + 1}`, paras: cur });
  }
  if (!chapters.length) throw new Error('This file has no readable text.');
  return { title, author, chapters };
}

// ---------- EPUB ----------

function htmlToChapter(html: string): { title: string; paras: string[] } {
  let h = html.replace(/<head[\s\S]*?<\/head>/gi, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  const hm = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i.exec(h);
  const title = hm ? clean(hm[1]) : '';
  if (hm) h = h.replace(hm[0], '');
  h = h.replace(/<\/(p|div|h[1-6]|li|blockquote|tr)>|<br\s*\/?>/gi, '\n\n').replace(/<[^>]+>/g, '');
  const paras = decode(h)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return { title, paras };
}

async function parseEpub(uri: string, fileTitle: string): Promise<Parsed> {
  const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const read = async (path: string) => {
    const f = zip.file(path) ?? zip.file(decodeURIComponent(path));
    return f ? f.async('string') : null;
  };

  const container = await read('META-INF/container.xml');
  const opfPath = container ? attr(/<rootfile\b[^>]*>/i.exec(container)?.[0] ?? '', 'full-path') : '';
  const opf = opfPath ? await read(opfPath) : null;
  if (!opf) throw new Error('This EPUB could not be read.');
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';

  const manifest: Record<string, { href: string; type: string; props: string }> = {};
  for (const tag of opf.match(/<item\b[^>]*>/gi) ?? []) {
    manifest[attr(tag, 'id')] = { href: attr(tag, 'href'), type: attr(tag, 'media-type'), props: attr(tag, 'properties') };
  }
  const spine = [...opf.matchAll(/<itemref\b[^>]*>/gi)].map((m) => attr(m[0], 'idref'));

  const title = clean(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opf)?.[1] ?? '') || fileTitle;
  const author = clean(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(opf)?.[1] ?? '') || 'Unknown author';

  const chapters: Chapter[] = [];
  for (const idref of spine) {
    const item = manifest[idref];
    if (!item || !/x?html/i.test(item.type)) continue;
    const html = await read(base + item.href.split('#')[0]);
    if (!html) continue;
    const ch = htmlToChapter(html);
    if (ch.paras.join(' ').length < 80) continue; // covers, blank pages
    chapters.push({ title: ch.title || `Chapter ${chapters.length + 1}`, paras: ch.paras });
  }
  if (!chapters.length) throw new Error('This EPUB has no readable text.');
  let cover: Cover | undefined;
  try { cover = await findEpubCover(zip, opf, manifest, base); } catch { /* a missing cover never blocks the import */ }
  return { title, author, chapters, cover };
}

const IMG = /\.(jpe?g|png|webp|gif)$/i;

// Cover lookup, in order: EPUB 3 "cover-image" property, EPUB 2 <meta name="cover">, the guide's cover page,
// images named "cover", and finally the largest picture in the book (but never a tiny decorative one).
async function findEpubCover(zip: JSZip, opf: string, manifest: Record<string, { href: string; type: string; props: string }>, base: string): Promise<Cover | undefined> {
  const join = (href: string) => {
    const parts = (base + decodeURI(href.split('#')[0])).split('/');
    const out: string[] = [];
    for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
    return out.join('/');
  };
  const load = async (path: string): Promise<Cover | undefined> => {
    const f = zip.file(path) ?? zip.file(decodeURIComponent(path));
    if (!f || !IMG.test(path)) return undefined;
    const b64 = await f.async('base64');
    if (b64.length < 4000) return undefined; // under about 3 KB: an icon, not a cover
    const ext = (IMG.exec(path)?.[1] ?? 'jpg').toLowerCase().replace('jpeg', 'jpg');
    return { b64, ext };
  };
  const items = Object.values(manifest);
  const images = items.filter((m) => /^image\//i.test(m.type) || IMG.test(m.href));
  // 1. EPUB 3
  const v3 = items.find((m) => /\bcover-image\b/.test(m.props));
  if (v3) { const c = await load(join(v3.href)); if (c) return c; }
  // 2. EPUB 2
  const metaTag = (opf.match(/<meta\b[^>]*>/gi) ?? []).find((t) => attr(t, 'name').toLowerCase() === 'cover');
  const id2 = metaTag ? attr(metaTag, 'content') : '';
  if (id2 && manifest[id2]) {
    const m = manifest[id2];
    if (/^image\//i.test(m.type) || IMG.test(m.href)) { const c = await load(join(m.href)); if (c) return c; }
    else { const c = await firstImageIn(m.href); if (c) return c; }
  }
  // 3. guide reference
  const ref = (opf.match(/<reference\b[^>]*>/gi) ?? []).find((t) => attr(t, 'type').toLowerCase() === 'cover');
  if (ref) {
    const href = attr(ref, 'href');
    const c = IMG.test(href) ? await load(join(href)) : await firstImageIn(href);
    if (c) return c;
  }
  // 4. images with "cover" in the name
  for (const m of images.filter((m) => /cover|front/i.test(m.href))) { const c = await load(join(m.href)); if (c) return c; }
  // 5. largest picture in the package
  let best: Cover | undefined;
  for (const m of images.slice(0, 12)) {
    const c = await load(join(m.href));
    if (c && (!best || c.b64.length > best.b64.length)) best = c;
  }
  return best && best.b64.length > 20000 ? best : undefined;

  async function firstImageIn(pageHref: string): Promise<Cover | undefined> {
    const pagePath = join(pageHref);
    const f = zip.file(pagePath) ?? zip.file(decodeURIComponent(pagePath));
    if (!f) return undefined;
    const html = await f.async('string');
    const src = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i.exec(html)?.[1] ?? /<image\b[^>]*xlink:href\s*=\s*["']([^"']+)["']/i.exec(html)?.[1];
    if (!src) return undefined;
    const dir = pagePath.includes('/') ? pagePath.slice(0, pagePath.lastIndexOf('/') + 1) : '';
    const parts = (dir + decodeURI(src)).split('/');
    const out: string[] = [];
    for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
    return load(out.join('/'));
  }
}

// ---------- HTML and Markdown ----------

function parseHtmlFile(raw: string, fileTitle: string): Parsed {
  const title = clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw)?.[1] ?? '') || fileTitle;
  const author = attr(/<meta\b[^>]*name=["']author["'][^>]*>/i.exec(raw)?.[0] ?? '', 'content') || 'Unknown author';
  const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(raw)?.[1] ?? raw;
  const parts = body.split(/(?=<h[12][ >])/i);
  const chapters: Chapter[] = [];
  for (const part of parts) {
    const ch = htmlToChapter(part);
    if (!ch.paras.length) continue;
    chapters.push({ title: ch.title || `Part ${chapters.length + 1}`, paras: ch.paras });
  }
  if (!chapters.length) throw new Error('This file has no readable text.');
  return { title, author, chapters };
}

function parseMarkdown(raw: string, fileTitle: string): Parsed {
  const text = raw.replace(/\r\n?/g, '\n').replace(/^---[\s\S]*?\n---\n/, '');
  const lines = text.split('\n');
  const chapters: Chapter[] = [];
  let title = fileTitle;
  let cur: { title: string; lines: string[] } = { title: '', lines: [] };
  const flush = () => {
    const paras = paragraphs(cur.lines.join('\n').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|\*|_|`)/g, '').replace(/^>\s?/gm, ''));
    if (paras.length) chapters.push({ title: cur.title || `Part ${chapters.length + 1}`, paras });
  };
  let firstH1 = true;
  for (const line of lines) {
    const h = /^(#{1,2})\s+(.+)$/.exec(line);
    if (h) {
      if (h[1] === '#' && firstH1 && !cur.lines.join('').trim()) { title = h[2].trim(); firstH1 = false; cur = { title: '', lines: [] }; continue; }
      flush();
      cur = { title: h[2].trim(), lines: [] };
    } else {
      cur.lines.push(line.replace(/^#{3,6}\s+/, ''));
    }
  }
  flush();
  if (!chapters.length) throw new Error('This file has no readable text.');
  return { title, author: 'Unknown author', chapters };
}

// ---------- DOCX, ODT, RTF, DOC ----------

const xmlText = (x: string) => decode(x.replace(/<w:tab\/>/g, ' ').replace(/<w:br\/>/g, ' ').replace(/<[^>]+>/g, ''));

function chaptersFromParas(items: { text: string; heading: boolean }[]): Chapter[] {
  const chapters: Chapter[] = [];
  let cur: Chapter = { title: '', paras: [] };
  const flush = () => { if (cur.paras.length) chapters.push({ title: cur.title || `Part ${chapters.length + 1}`, paras: cur.paras }); };
  for (const it of items) {
    if (it.heading && it.text.length < 120) { flush(); cur = { title: it.text, paras: [] }; }
    else cur.paras.push(it.text);
  }
  flush();
  // no headings: cut long text into parts
  if (chapters.length === 1 && chapters[0].paras.join(' ').length > 12000 && !chapters[0].title.match(/\D/)) return splitLong(chapters[0].paras);
  if (chapters.length === 1 && chapters[0].title === 'Part 1') return splitLong(chapters[0].paras);
  return chapters;
}

function splitLong(paras: string[]): Chapter[] {
  const out: Chapter[] = [];
  let cur: string[] = []; let size = 0;
  for (const p of paras) {
    cur.push(p); size += p.length;
    if (size > 5000) { out.push({ title: `Part ${out.length + 1}`, paras: cur }); cur = []; size = 0; }
  }
  if (cur.length) out.push({ title: `Part ${out.length + 1}`, paras: cur });
  return out;
}

async function parseDocx(uri: string, fileTitle: string): Promise<Parsed> {
  const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const doc = await zip.file('word/document.xml')?.async('string');
  if (!doc) throw new Error('This Word file could not be read.');
  const core = (await zip.file('docProps/core.xml')?.async('string')) ?? '';
  const title = clean(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(core)?.[1] ?? '') || fileTitle;
  const author = clean(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(core)?.[1] ?? '') || 'Unknown author';
  const items: { text: string; heading: boolean }[] = [];
  for (const m of doc.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const text = xmlText((m[0].match(/<w:t[^>]*>[\s\S]*?<\/w:t>|<w:tab\/>|<w:br\/>/g) ?? []).join('')).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const style = /<w:pStyle w:val="([^"]+)"/.exec(m[0])?.[1] ?? '';
    items.push({ text, heading: /^(heading\s?[12]|title|chapter)/i.test(style) });
  }
  if (!items.length) throw new Error('This Word file has no readable text.');
  return { title, author, chapters: chaptersFromParas(items) };
}

async function parseOdt(uri: string, fileTitle: string): Promise<Parsed> {
  const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const doc = await zip.file('content.xml')?.async('string');
  if (!doc) throw new Error('This document could not be read.');
  const items: { text: string; heading: boolean }[] = [];
  for (const m of doc.matchAll(/<text:(h|p)[ >][\s\S]*?<\/text:\1>/g)) {
    const text = clean(m[0]);
    if (text) items.push({ text, heading: m[1] === 'h' });
  }
  if (!items.length) throw new Error('This document has no readable text.');
  return { title: fileTitle, author: 'Unknown author', chapters: chaptersFromParas(items) };
}

function parseRtf(raw: string, fileTitle: string): Parsed {
  const t = raw
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\\par[d]?\b ?/g, '\n\n')
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, n) => String.fromCharCode(n < 0 ? n + 65536 : Number(n)))
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '');
  const paras = t.split(/\n\s*\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!paras.length) throw new Error('This file has no readable text.');
  return { title: fileTitle, author: 'Unknown author', chapters: splitLong(paras) };
}

// Old binary Word files (.doc): the text is stored in plain runs. This reads those runs (no pictures or styling).
async function parseDoc(uri: string, fileTitle: string): Promise<Parsed> {
  const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const bin = atob(b64);
  const n = bin.length;
  const good = (c: number) => (c >= 32 && c < 127) || c === 13 || c === 9 || (c >= 160 && c <= 255) || c === 0x2019 || c === 0x201c || c === 0x201d || c === 0x2013 || c === 0x2014 || c === 0x2018 || c === 0x2026;
  // 8-bit runs
  const runs8: string[] = [];
  let cur = '';
  for (let i = 0; i < n; i++) {
    const c = bin.charCodeAt(i);
    if (good(c)) cur += c === 13 ? '\n' : String.fromCharCode(c);
    else { if (cur.length >= 30) runs8.push(cur); cur = ''; }
  }
  if (cur.length >= 30) runs8.push(cur);
  // 16-bit runs (UTF-16 little endian)
  const runs16: string[] = [];
  cur = '';
  for (let i = 0; i + 1 < n; i += 2) {
    const c = bin.charCodeAt(i) | (bin.charCodeAt(i + 1) << 8);
    if (good(c)) cur += c === 13 ? '\n' : String.fromCharCode(c);
    else { if (cur.length >= 30) runs16.push(cur); cur = ''; }
  }
  if (cur.length >= 30) runs16.push(cur);
  const score = (r: string[]) => r.reduce((a, x) => a + x.length, 0);
  const pick = score(runs16) > score(runs8) ? runs16 : runs8;
  const text = pick.join('\n\n').replace(/\u0001|\u0013|\u0014|\u0015/g, '');
  const paras = text.split(/\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 2 && /[a-z]{3}/i.test(x));
  if (paras.join(' ').length < 200) throw new Error('This old .doc file could not be read well. Open it in Word or Google Docs, save it as .docx, and try again.');
  return { title: fileTitle, author: 'Unknown author', chapters: splitLong(paras) };
}

// ---------- entry point ----------

export async function parseFile(uri: string, name: string): Promise<Parsed> {
  const lower = name.toLowerCase();
  const fileTitle = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled';
  if (lower.endsWith('.epub')) return parseEpub(uri, fileTitle);
  if (lower.endsWith('.txt')) {
    const raw = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
    return parseTxt(raw, fileTitle);
  }
  if (/\.(html?|xhtml)$/.test(lower)) {
    const raw = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
    return parseHtmlFile(raw, fileTitle);
  }
  if (/\.(md|markdown)$/.test(lower)) {
    const raw = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
    return parseMarkdown(raw, fileTitle);
  }
  if (lower.endsWith('.docx') || lower.endsWith('.dotx')) return parseDocx(uri, fileTitle);
  if (lower.endsWith('.doc')) return parseDoc(uri, fileTitle);
  if (lower.endsWith('.odt')) return parseOdt(uri, fileTitle);
  if (lower.endsWith('.rtf')) {
    const raw = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
    return parseRtf(raw, fileTitle);
  }
  if (lower.endsWith('.pdf')) {
    await openPdf(uri);
    const e: any = new Error('The PDF was opened in your phone’s PDF app. Reading PDFs inside the app is still coming.');
    e.info = true;
    throw e;
  }
  if (/\.(cbz|cbr)$/.test(lower)) throw new Error('Comic files (CBZ) are coming soon.');
  throw new Error('That file type is not supported yet. EPUB, DOCX, DOC, ODT, RTF, TXT, HTML and Markdown files work.');
}

export function makeBook(p: Parsed): Book {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const words = p.chapters.reduce((n, c) => n + c.paras.join(' ').split(/\s+/).length, 0);
  let h = 0;
  for (const ch of p.title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    id,
    title: p.title,
    author: p.author,
    chapterCount: p.chapters.length,
    words,
    color: coverColors[h % coverColors.length],
    addedAt: Date.now(),
    chapter: 0,
    scroll: 0,
    bookmarks: [],
    category: guessCategory(words),
    ...(p.cover ? { _cover: p.cover } : {}),
  };
}
