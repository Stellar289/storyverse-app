import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { Book, Chapter } from './store';
import { coverColors } from '../theme';

export type Parsed = { title: string; author: string; chapters: Chapter[] };

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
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

  const manifest: Record<string, { href: string; type: string }> = {};
  for (const tag of opf.match(/<item\b[^>]*>/gi) ?? []) {
    manifest[attr(tag, 'id')] = { href: attr(tag, 'href'), type: attr(tag, 'media-type') };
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
  return { title, author, chapters };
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
  throw new Error('Only EPUB and TXT files can be imported for now.');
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
  };
}
