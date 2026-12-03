// Builds assets/comics.json: vintage public-domain / openly shared comics on the Internet Archive that have a CBZ file.
// Each row: [id, title, creator, year, file, bytes, category]
import fs from 'node:fs';
const UA = { 'User-Agent': 'StoryVerse/0.6 (free reading app; github.com/Stellar289/storyverse-app)' };
const MAX = 45 * 1024 * 1024; // bigger files can run a phone out of memory
const PD = '(licenseurl:*publicdomain* OR licenseurl:*zero*)';
const QUERIES = [
  `format:"Comic Book ZIP" AND ${PD} AND (subject:comic OR subject:comics OR subject:"comic books" OR title:comics OR title:comic)`,
  `format:"Comic Book ZIP" AND ${PD} AND (title:"little nemo" OR title:"flash gordon" OR title:"buck rogers" OR title:"golden age")`,
];
// Modern, franchise or non-comic material that is sometimes mislabelled as public domain: never included.
const DENY = /(yogi|zorro|rifleman|deadpool|fantastic four|fables|invincible|marvel|dc comics|batman|superman|spider|x-men|avengers|manga|nintendo|neo geo|trading card|card set|yuru|priest|tekken|strategy guide|manual|magazine|pulp|digital pack|compendium|walking dead|image comics|dark horse|\bmaus\b|hentai|adult|erotic|lust)/i;
const OK_NOYEAR = /(western|cowboy|roy rogers|gene autry|lone ranger|hopalong|cisco|rocky lane|tim holt|durango|lash larue|zorro|flash gordon|buck rogers|little nemo|green hornet|phantom|mandrake|john wayne|zane grey|rifleman|monte hale|rex allen|big little|pre-?code|adventures into the unknown|rod cameron|buster crabbe|tex ritter|yogi bear|golden age|fawcett)/i;
const CATS = [
  ['Western', /(western|cowboy|roy rogers|gene autry|lone ranger|hopalong|cisco|rocky lane|tim holt|durango|lash larue|monte hale|rex allen|rifleman|john wayne|zane grey|rod cameron|buster crabbe|tex ritter)/i],
  ['Superhero', /(green hornet|phantom|mandrake|superworld|captain|hero|super)/i],
  ['Horror', /(horror|unknown|weird|ghost|haunt|terror|mystery)/i],
  ['Sci-Fi', /(flash gordon|buck rogers|science|space|planet|rocket)/i],
  ['Funny', /(nemo|yogi|funny|koko|humor|bear|duck|cartoon)/i],
  ['Adventure', /(zorro|tarzan|adventure|jungle|big little|pirate)/i],
];
const cat = (t) => (CATS.find(([, re]) => re.test(t)) || ['Classic'])[0];
const one = (v) => (Array.isArray(v) ? String(v[0] ?? '') : v == null ? '' : String(v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); } catch {}
    await sleep(1500 * (i + 1));
  }
  return null;
}
const cand = new Map();
for (const q of QUERIES) {
  for (let page = 1; page <= 6; page++) {
    const j = await getJson('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads&sort[]=downloads+desc&rows=100&page=' + page + '&output=json');
    const docs = j?.response?.docs ?? [];
    for (const d of docs) cand.set(one(d.identifier), { id: one(d.identifier), title: one(d.title), creator: one(d.creator), year: one(d.year), dl: Number(d.downloads) || 0 });
    if (docs.length < 100) break;
  }
}
console.log('candidates', cand.size);
const keep = [...cand.values()].filter((c) => {
  const text = `${c.id} ${c.title}`;
  if (DENY.test(text)) return false;
  const y = parseInt(c.year, 10);
  if (y) return y >= 1890 && y <= 1963;
  return OK_NOYEAR.test(text);
});
console.log('after filter', keep.length);
const out = [];
let i = 0;
async function worker() {
  while (i < keep.length) {
    const c = keep[i++];
    const m = await getJson('https://archive.org/metadata/' + encodeURIComponent(c.id));
    const files = (m?.files ?? []).filter((f) => /\.cbz$/i.test(f.name) && Number(f.size) > 20000 && Number(f.size) <= MAX);
    if (!files.length) continue;
    files.sort((a, b) => Number(b.size) - Number(a.size));
    const f = files[0];
    const t = c.title.replace(/\s+/g, ' ').trim();
    out.push([c.id, t, c.creator.slice(0, 60), c.year, f.name, Number(f.size), cat(t), c.dl]);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
out.sort((a, b) => b[7] - a[7]);
fs.mkdirSync('assets', { recursive: true });
fs.writeFileSync('assets/comics.json', JSON.stringify(out.slice(0, 500).map((r) => r.slice(0, 7))));
console.log('wrote', Math.min(out.length, 500));
