const UA = { 'User-Agent': 'StoryVerse/0.6 (free reading app)' };
const adv = (q, rows = 40, page = 1) => 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads&fl[]=collection&fl[]=licenseurl&sort[]=downloads+desc&rows=' + rows + '&page=' + page + '&output=json';
async function run(label, q) {
  const r = await fetch(adv(q), { headers: UA });
  const j = await r.json();
  console.log(`\n### ${label}: ${q}\nnumFound=${j.response.numFound}`);
  const cols = {};
  for (const d of j.response.docs) {
    (Array.isArray(d.collection) ? d.collection : [d.collection]).filter((c) => c && !c.startsWith('fav-')).forEach((c) => (cols[c] = (cols[c] || 0) + 1));
    console.log(`- ${d.identifier} | ${String(d.title).slice(0, 60)} | ${d.year || ''} | dl=${d.downloads} | ${String(d.licenseurl || '').slice(0, 50)}`);
  }
  console.log('collections:', JSON.stringify(cols));
}
await run('PD cbz', 'format:"Comic Book ZIP" AND licenseurl:*publicdomain*');
await run('PD cbz comics subject', 'format:"Comic Book ZIP" AND licenseurl:*publicdomain* AND (subject:comic OR subject:comics OR subject:"comic books")');
await run('golden age', 'format:"Comic Book ZIP" AND (subject:"golden age" OR title:"golden age") AND licenseurl:*publicdomain*');
await run('pd comic collections', 'collection:(comics_inbox) AND licenseurl:*publicdomain* AND format:"Comic Book ZIP"');
await run('DCM', 'subject:"digital comic museum"');
await run('DCM title', 'creator:"Digital Comic Museum" OR publisher:"Digital Comic Museum"');
