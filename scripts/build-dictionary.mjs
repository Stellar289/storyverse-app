// Builds an offline dictionary from Webster's 1913 Unabridged Dictionary (public domain).
// Output: out-dict/dict-<letter>.json, each a map { word: [definitions...] }, small enough for phones.
import fs from 'node:fs';
const URLS = [
  'https://raw.githubusercontent.com/matthewreagan/WebstersEnglishDictionary/master/dictionary_compact.json',
  'https://raw.githubusercontent.com/matthewreagan/WebstersEnglishDictionary/master/dictionary.json',
];
let data = null;
for (const u of URLS) {
  const r = await fetch(u);
  if (r.ok) { data = await r.json(); console.log('loaded', u); break; }
}
if (!data) throw new Error('Could not download the dictionary source');
const shards = {};
let n = 0;
for (const [wordRaw, val] of Object.entries(data)) {
  const word = wordRaw.toLowerCase().trim();
  if (!/^[a-z][a-z' -]{1,30}$/.test(word)) continue;
  let def = typeof val === 'string' ? val : val?.definition ?? val?.definitions?.join(' ') ?? '';
  def = String(def).replace(/\s+/g, ' ').trim();
  if (!def) continue;
  def = def.slice(0, 520);
  const k = word[0];
  (shards[k] ||= {})[word] = def;
  n++;
}
fs.mkdirSync('out-dict', { recursive: true });
const index = {};
for (const [k, v] of Object.entries(shards)) {
  const s = JSON.stringify(v);
  fs.writeFileSync(`out-dict/dict-${k}.json`, s);
  index[k] = s.length;
}
fs.writeFileSync('out-dict/dict-index.json', JSON.stringify({ words: n, shards: index, source: "Webster's Unabridged Dictionary, 1913 (public domain)" }));
console.log('words', n, 'bytes', Object.values(index).reduce((a, b) => a + b, 0));
