// Diagnostic: checks which free services answer from a normal server. Output only, changes nothing.
const UA = { 'User-Agent': 'StoryVerse/0.6 (free reading app; contact via github.com/Stellar289/storyverse-app)' };
const show = (k, v) => console.log(`\n### ${k}\n${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
async function j(url, headers = UA) {
  try { const r = await fetch(url, { headers }); const t = await r.text(); return { status: r.status, body: t.slice(0, 1500) }; }
  catch (e) { return { error: String(e) }; }
}
const adv = (q, rows = 5, extra = '') => 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=downloads&fl[]=collection&sort[]=downloads+desc&rows=' + rows + '&output=json' + extra;
for (const q of [
  'collection:digitalcomicmuseum',
  'collection:comics',
  'collection:comic_books',
  'collection:comicbookplus',
  'collection:golden_age_comics',
  'format:"Comic Book ZIP" AND mediatype:texts',
  'format:"Comic Book ZIP" AND subject:comics',
  'format:"Comic Book ZIP" AND licenseurl:*publicdomain*',
]) {
  const r = await j(adv(q, 3));
  let n = '';
  try { n = JSON.parse(r.body).response?.numFound; } catch {}
  show('IA search: ' + q, { status: r.status, numFound: n, sample: r.body.slice(0, 500) });
}
// find a CBZ item and read metadata
try {
  const r = await fetch(adv('format:"Comic Book ZIP" AND mediatype:texts', 5), { headers: UA });
  const d = (await r.json()).response.docs;
  for (const it of d.slice(0, 3)) {
    const m = await (await fetch('https://archive.org/metadata/' + it.identifier, { headers: UA })).json();
    show('meta ' + it.identifier, { title: it.title, collection: it.collection, cbz: (m.files || []).filter((f) => /\.cbz$/i.test(f.name)).map((f) => [f.name, f.size]) });
  }
} catch (e) { show('meta error', String(e)); }
for (const n of ['Jane_Austen', 'Arthur_Conan_Doyle', 'William_Shakespeare']) {
  show('wiki ' + n + ' (with UA)', await j('https://en.wikipedia.org/api/rest_v1/page/summary/' + n));
  show('wiki ' + n + ' (no UA)', await j('https://en.wikipedia.org/api/rest_v1/page/summary/' + n, {}));
}
show('webster raw', await j('https://raw.githubusercontent.com/matthewreagan/WebstersEnglishDictionary/master/dictionary_compact.json'));
const h = await fetch('https://raw.githubusercontent.com/matthewreagan/WebstersEnglishDictionary/master/dictionary_compact.json', { method: 'HEAD' }).catch(() => null);
show('webster size', h ? h.headers.get('content-length') : 'none');
