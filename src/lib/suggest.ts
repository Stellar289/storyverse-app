// Finds a name that looks like a new character or place. Suggestion only, nothing is added automatically.
const STOP = new Set([
  'The', 'And', 'But', 'She', 'Her', 'His', 'They', 'Then', 'When', 'While', 'Where', 'What', 'Who', 'Why', 'How',
  'This', 'That', 'These', 'Those', 'There', 'Here', 'With', 'Without', 'From', 'Into', 'Over', 'Under', 'After',
  'Before', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February',
  'March', 'April', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'God', 'Mister',
  'Missus', 'Yes', 'Not', 'Now', 'Just', 'Maybe', 'Perhaps', 'Still', 'Some', 'Every', 'Each', 'Once', 'Chapter',
]);

export function findNewName(text: string, known: string[], dismissed: string[]): string | null {
  const skip = new Set<string>();
  for (const k of [...known, ...dismissed]) for (const w of k.split(/\s+/)) skip.add(w.toLowerCase());

  const counts = new Map<string, number>();
  const tokens = text.split(/\s+/);
  for (let i = 1; i < tokens.length; i++) {
    if (/[.!?:"”“]$/.test(tokens[i - 1])) continue; // start of a sentence, any word can be capitalized
    const w = tokens[i].replace(/^[^A-Za-z]+/, '').replace(/['’]s?$/, '').replace(/[^A-Za-z]+$/, '');
    if (!/^[A-Z][a-z]{2,}$/.test(w) || STOP.has(w) || skip.has(w.toLowerCase())) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestN = 1; // needs at least two mentions
  counts.forEach((n, w) => { if (n > bestN) { best = w; bestN = n; } });
  return best;
}
