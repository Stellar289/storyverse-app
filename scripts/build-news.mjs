// Builds assets/news.json: recent headlines about books, writing and comics from open RSS feeds.
// Only the headline, a short snippet, the link and the source are kept. Readers open the original site for the full article.
import fs from 'node:fs';
const UA = { 'User-Agent': 'Sxiri/0.9 (reading app news digest; github.com/Stellar289/storyverse-app)' };
const FEEDS = [
  ['Literary Hub', 'https://lithub.com/feed/', 'Books'],
  ['Book Riot', 'https://bookriot.com/feed/', 'Books'],
  ['Reactor', 'https://reactormag.com/feed/', 'Sci-Fi and Fantasy'],
  ['The Beat', 'https://www.comicsbeat.com/feed/', 'Comics'],
  ['Writer Unboxed', 'https://writerunboxed.com/feed/', 'Writing'],
  ['Jane Friedman', 'https://janefriedman.com/feed/', 'Writing'],
];
const strip = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#8217;|&rsquo;/g, "'").replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"').replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, ', ').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' ').replace(/&hellip;|&#8230;/g, '...').replace(/&#\d+;/g, '').replace(/—/g, ', ').replace(/\s+/g, ' ').trim();
const tag = (x, n) => { const m = new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i').exec(x); return m ? m[1] : ''; };
const out = [];
for (const [source, url, topic] of FEEDS) {
  try {
    const r = await fetch(url, { headers: UA });
    if (!r.ok) { console.log(source, 'HTTP', r.status); continue; }
    const xml = await r.text();
    const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
    let n = 0;
    for (const it of items.slice(0, 8)) {
      const title = strip(tag(it, 'title'));
      const link = strip(tag(it, 'link'));
      const date = Date.parse(strip(tag(it, 'pubDate'))) || 0;
      const desc = strip(tag(it, 'description')).slice(0, 220);
      const img = /<media:content[^>]*url="([^"]+)"/i.exec(it)?.[1] ?? /<enclosure[^>]*url="([^"]+\.(?:jpe?g|png|webp))"/i.exec(it)?.[1] ?? /<img[^>]*src="([^"]+)"/i.exec(it)?.[1] ?? '';
      if (!title || !/^https?:/.test(link)) continue;
      out.push({ title, link, date, snippet: desc, image: img, source, topic });
      n++;
    }
    console.log(source, n, 'items');
  } catch (e) { console.log(source, 'failed', String(e)); }
}
out.sort((a, b) => b.date - a.date);
console.log('total', out.length);
if (out.length >= 5) fs.writeFileSync('assets/news.json', JSON.stringify({ updated: Date.now(), items: out.slice(0, 60) }));
else console.log('Too few items, keeping the old file.');
