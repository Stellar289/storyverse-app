// Reads one story's own chapters and fills in its Characters, World and Plot. Nothing from other stories is ever used.
import { AiConfig, aiReady, askAi } from './ai';
import { Beat, Character, Place, PlaceKind, Project, uid } from './studio';
import { chapterSummary } from './storytools';

export type AnalyzeResult = { characters: number; places: number; beats: number; usedAi: boolean };

const SYSTEM =
  'You are a careful story analyst. You only report what is stated in the text you are given. Never invent facts. ' +
  'Reply with one JSON object and nothing else, in this exact shape: ' +
  '{"characters":[{"name":"","role":"","kind":"Main|Supporting","trait":"","appearance":"","relationships":""}],' +
  '"places":[{"name":"","kind":"Locations|History|Rules|Technology|Magic|Politics|Cultures","desc":""}],' +
  '"beat":{"title":"","desc":""}}. Keep every value short. Use empty strings when the text does not say.';

const KINDS: PlaceKind[] = ['Locations', 'History', 'Rules', 'Technology', 'Magic', 'Politics', 'Cultures'];

function parseJson(raw: string): any | null {
  const a = raw.indexOf('{'); const b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(raw.slice(a, b + 1)); } catch { return null; }
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const first = (n: string) => n.trim().split(/\s+/)[0].toLowerCase();

function addCharacter(p: Project, c: any, chapterTitle: string): boolean {
  const name = String(c?.name ?? '').trim();
  if (name.length < 2 || name.length > 40) return false;
  const found = p.characters.find((x) => same(x.name, name) || first(x.name) === first(name));
  if (found) {
    // Only fill blanks. Never overwrite what the writer typed.
    if (!found.trait && c.trait) found.trait = String(c.trait).slice(0, 80);
    if (!found.appearance && c.appearance) found.appearance = String(c.appearance).slice(0, 200);
    if (!found.relationships && c.relationships) found.relationships = String(c.relationships).slice(0, 200);
    if (!found.role && c.role) found.role = String(c.role).slice(0, 80);
    return false;
  }
  const ch: Character = {
    id: uid(), name, role: String(c.role || `First seen in ${chapterTitle}`).slice(0, 80), kind: c.kind === 'Main' ? 'Main' : 'Supporting',
    trait: String(c.trait ?? '').slice(0, 80), notes: 'Added by story analysis. Edit freely.',
    appearance: String(c.appearance ?? '').slice(0, 200), relationships: String(c.relationships ?? '').slice(0, 200),
  };
  p.characters.push(ch);
  return true;
}

function addPlace(p: Project, x: any): boolean {
  const name = String(x?.name ?? '').trim();
  if (name.length < 2 || name.length > 50) return false;
  if (p.places.some((q) => same(q.name, name))) return false;
  const kind = KINDS.includes(x.kind) ? (x.kind as PlaceKind) : 'Locations';
  const pl: Place = { id: uid(), name, kind, desc: String(x.desc ?? '').slice(0, 300) || 'Added by story analysis.' };
  p.places.push(pl);
  return true;
}

const STOP = new Set('The A An And But Or So If When While Then There Here This That These Those He She It They We You I His Her Their Our My Your Its In On At To From With Without Of For By As After Before Suddenly Maybe Perhaps Yes No Not What Why How Who Where Chapter Mr Mrs Ms Dr Miss Sir Lord Lady Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December'.split(' '));

// No AI available: find names that keep recurring in the text, and places that follow words like "in" or "at".
function localScan(p: Project) {
  const all = p.chapters.map((c) => c.text).join('\n');
  const count = new Map<string, number>();
  for (const m of all.matchAll(/(?<![.!?]\s)(?<!^)\b([A-Z][a-z]{2,})\b/gm)) {
    if (STOP.has(m[1])) continue;
    count.set(m[1], (count.get(m[1]) ?? 0) + 1);
  }
  const places = new Map<string, number>();
  for (const m of all.matchAll(/\b(?:in|at|to|from|into|near|inside|outside)\s+(?:the\s+)?([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)/g)) {
    if (STOP.has(m[1])) continue;
    places.set(m[1], (places.get(m[1]) ?? 0) + 1);
  }
  return { names: [...count].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 12), places: [...places].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8) };
}

export async function analyzeProject(p: Project, ai: AiConfig, onProgress?: (done: number, total: number) => void): Promise<AnalyzeResult> {
  const res: AnalyzeResult = { characters: 0, places: 0, beats: 0, usedAi: false };
  const chapters = p.chapters.filter((c) => c.text.trim().length > 200);
  const tooMany = chapters.length > 14;
  const pick = tooMany ? chapters.filter((_, i) => i % Math.ceil(chapters.length / 14) === 0) : chapters;

  if (aiReady(ai) && pick.length) {
    res.usedAi = true;
    let done = 0;
    for (const c of pick) {
      onProgress?.(done, pick.length);
      try {
        const text = c.text.length > 6000 ? `${c.text.slice(0, 3500)}\n...\n${c.text.slice(-2000)}` : c.text;
        const raw = await askAi(ai, SYSTEM, `Story: "${p.title}". Chapter: "${c.title}".\n\n${text}`);
        const j = parseJson(raw);
        if (j) {
          for (const x of j.characters ?? []) if (addCharacter(p, x, c.title)) res.characters++;
          for (const x of j.places ?? []) if (addPlace(p, x)) res.places++;
          const b = j.beat;
          if (b?.title && !p.plot.some((q) => same(q.title, String(b.title)))) {
            const idx = p.chapters.indexOf(c); const n = p.chapters.length;
            const act: Beat['act'] = idx < n / 3 ? 'Act 1' : idx < (2 * n) / 3 ? 'Act 2' : 'Act 3';
            p.plot.push({ id: uid(), title: String(b.title).slice(0, 80), desc: String(b.desc ?? '').slice(0, 300), act, done: true });
            res.beats++;
          }
        }
      } catch { /* one chapter failing must not stop the rest */ }
      done++;
    }
    onProgress?.(pick.length, pick.length);
  } else {
    const s = localScan(p);
    for (const [n] of s.names) if (addCharacter(p, { name: n, kind: 'Supporting' }, 'the story')) res.characters++;
    for (const [n] of s.places) if (addPlace(p, { name: n, kind: 'Locations' })) res.places++;
    for (const c of chapters) {
      if (p.plot.some((q) => same(q.title, c.title))) continue;
      const idx = p.chapters.indexOf(c); const n = p.chapters.length;
      p.plot.push({ id: uid(), title: c.title, desc: chapterSummary(c, 2).slice(0, 300), act: idx < n / 3 ? 'Act 1' : idx < (2 * n) / 3 ? 'Act 2' : 'Act 3', done: true });
      res.beats++;
    }
  }
  return res;
}
