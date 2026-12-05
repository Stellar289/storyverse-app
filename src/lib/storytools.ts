// Project-only helpers for the Author Studio: search, consistency hints, idea organizer and the context the
// Story Assistant sees. Everything works offline. Nothing here ever reads another project.
import { Beat, Project, SChapter, uid, wordCount } from './studio';

export type Hit = { kind: 'Chapter' | 'Character' | 'Place' | 'Note' | 'Plot' | 'Timeline' | 'Research' | 'Saved' | 'Overview'; title: string; snippet: string; ref: string };

const snip = (text: string, q: string) => {
  const at = text.toLowerCase().indexOf(q);
  if (at < 0) return text.slice(0, 120);
  return (at > 40 ? '…' : '') + text.slice(Math.max(0, at - 40), at + 100).replace(/\s+/g, ' ') + '…';
};

export function searchProject(p: Project, raw: string): Hit[] {
  const q = raw.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: Hit[] = [];
  const add = (kind: Hit['kind'], title: string, text: string, ref: string) => {
    if (`${title} ${text}`.toLowerCase().includes(q)) out.push({ kind, title, snippet: snip(text || title, q), ref });
  };
  p.chapters.forEach((c, i) => add('Chapter', `${i + 1}. ${c.title}`, c.text, c.id));
  p.characters.forEach((c) => add('Character', c.name, Object.values(c).filter((v) => typeof v === 'string').join(' · '), c.id));
  p.places.forEach((x) => add('Place', `${x.name} (${x.kind})`, `${x.desc} ${x.connected ?? ''} ${x.reference ?? ''}`, x.id));
  p.notes.forEach((n) => add('Note', 'Note', n.text, n.id));
  p.plot.forEach((b) => add('Plot', b.title, b.desc, b.id));
  p.timeline.forEach((e) => add('Timeline', `${e.when} ${e.title}`, e.desc, e.id));
  p.research.forEach((r) => add('Research', r.title, `${r.note} ${r.link}`, r.id));
  p.saved.forEach((s) => add('Saved', 'Saved suggestion', s.text, s.id));
  add('Overview', 'Story overview', Object.values(p.overview).join(' · '), 'overview');
  return out;
}

export const mentions = (p: Project, name: string): { chapter: SChapter; index: number; count: number }[] => {
  const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
  const out: { chapter: SChapter; index: number; count: number }[] = [];
  p.chapters.forEach((c, i) => { const n = (c.text.match(re) ?? []).length; if (n) out.push({ chapter: c, index: i, count: n }); });
  return out;
};

// Plain, honest observations. They are hints for the author, never corrections.
export function consistencyHints(p: Project): string[] {
  const out: string[] = [];
  for (const c of p.characters) {
    const m = mentions(p, c.name.split(/\s+/)[0]);
    if (!m.length && p.chapters.some((x) => x.text.trim())) out.push(`${c.name} is in your Character Library but is not mentioned in any chapter yet.`);
  }
  const seen = new Map<string, string>();
  for (const e of p.timeline) {
    const k = e.when.trim().toLowerCase();
    if (!k) continue;
    if (seen.has(k)) out.push(`Two timeline events share the date "${e.when}": "${seen.get(k)}" and "${e.title}". Is that intended?`);
    else seen.set(k, e.title);
  }
  const empty = p.chapters.filter((c) => !c.text.trim()).length;
  if (empty && p.chapters.length > 1) out.push(`${empty} chapter${empty === 1 ? ' is' : 's are'} still empty.`);
  const colors = ['blue', 'green', 'brown', 'grey', 'gray', 'hazel', 'black'];
  for (const c of p.characters) {
    const first = c.name.split(/\s+/)[0];
    const found = new Set<string>();
    for (const ch of p.chapters) {
      const re = new RegExp(`${first}[^.!?]{0,60}\\b(${colors.join('|')}) eyes|\\b(${colors.join('|')}) eyes[^.!?]{0,40}${first}`, 'gi');
      for (const m of ch.text.matchAll(re)) found.add((m[1] ?? m[2]).toLowerCase());
    }
    if (found.size > 1) out.push(`${c.name}'s eyes are described in different ways: ${[...found].join(', ')}. Worth checking.`);
  }
  return out;
}

export function questionsFor(p: Project): string[] {
  const q: string[] = [];
  const o = p.overview;
  if (!o.premise.trim()) q.push('What is the story about, in one or two sentences?');
  if (!o.conflict.trim()) q.push('What does your main character want, and what stands in the way?');
  if (!o.stakes.trim()) q.push('What happens if they fail? What is at stake, and for whom?');
  if (!o.ending.trim()) q.push('Do you know how it ends? Even a rough idea helps you aim.');
  p.characters.filter((c) => c.kind === 'Main').slice(0, 3).forEach((c) => {
    if (!c.motivations) q.push(`What does ${c.name} want most, and why?`);
    if (!c.fears) q.push(`What is ${c.name} afraid of?`);
    if (!c.secrets) q.push(`What is ${c.name} hiding, and from whom?`);
    if (!c.arc) q.push(`How is ${c.name} different at the end than at the start?`);
  });
  if (!p.places.length) q.push('Where does the story happen? Describe one place the reader will remember.');
  if (!p.plot.length) q.push('What are the three or four turning points of your story?');
  return q.slice(0, 8);
}

// ---------- Idea to Story ----------

const THEMES: [RegExp, string][] = [
  [/love|heart|romance|marry|wedding/i, 'Love and sacrifice'], [/war|battle|soldier|army/i, 'Duty versus conscience'],
  [/magic|wizard|dragon|spell|kingdom/i, 'Power and its price'], [/family|mother|father|sister|brother|son|daughter/i, 'Family and belonging'],
  [/revenge|murder|kill|detective|crime/i, 'Justice and revenge'], [/space|robot|future|machine|ai\b|planet/i, 'Humanity and technology'],
  [/escape|journey|travel|quest|sea|voyage/i, 'Freedom and the unknown'], [/secret|lie|hidden|mystery/i, 'Truth and deception'],
  [/death|ghost|haunt|grave|dead/i, 'Loss and memory'], [/home|city|village|island/i, 'Home and identity'],
];

const ACTS: { title: string; desc: string; act: Beat['act'] }[] = [
  { title: 'Opening image', desc: 'Show the main character in their ordinary world, and what is missing from it.', act: 'Act 1' },
  { title: 'The disruption', desc: 'Something happens that the character cannot ignore.', act: 'Act 1' },
  { title: 'The choice', desc: 'The character decides to act. What do they want now?', act: 'Act 1' },
  { title: 'Rising trouble', desc: 'Attempts to get what they want make things harder. Introduce allies and enemies.', act: 'Act 2' },
  { title: 'Midpoint turn', desc: 'A discovery or reversal changes what the character believes the story is about.', act: 'Act 2' },
  { title: 'Everything goes wrong', desc: 'Pressure peaks. The character loses something that matters.', act: 'Act 2' },
  { title: 'The final choice', desc: 'With what they have learned, the character chooses how to face the conflict.', act: 'Act 3' },
  { title: 'Climax', desc: 'The conflict is faced directly. The stakes are paid or won.', act: 'Act 3' },
  { title: 'Closing image', desc: 'Show how the world, and the character, are different now.', act: 'Act 3' },
];

export type Foundation = { premise: string; themes: string[]; questions: string[]; conflict: string[]; stakes: string[]; beats: Beat[]; characters: string[] };

export function organizeIdea(idea: string): Foundation {
  const text = idea.trim().replace(/\s+/g, ' ');
  const themes = THEMES.filter(([re]) => re.test(text)).map(([, t]) => t).slice(0, 3);
  if (!themes.length) themes.push('Change and growth', 'Choices and consequences');
  const names = [...new Set(text.match(/\b[A-Z][a-z]{2,}\b/g) ?? [])].filter((w) => !/^(The|A|An|When|After|Before|While|But|And|Who|What)$/.test(w)).slice(0, 4);
  return {
    premise: text.endsWith('.') ? text : `${text}.`,
    themes,
    questions: [
      'Who is the story about, and what do they want more than anything?',
      'What is the one thing that makes this situation impossible to ignore?',
      'Who or what is working against them, and why?',
      'What does the main character believe at the start that may turn out to be wrong?',
      'Where and when does it happen, and how does that shape the story?',
      'What would a reader remember about the ending?',
    ],
    conflict: ['Outer conflict: what does the character have to do or overcome?', 'Inner conflict: what are they afraid of, or refusing to face?'],
    stakes: ['What do they lose if they fail?', 'Who else is affected, and how soon?'],
    beats: ACTS.map((a) => ({ id: uid(), title: a.title, desc: a.desc, act: a.act, done: false })),
    characters: names,
  };
}

// ---------- context for the Story Assistant (this project only) ----------

export function chapterSummary(c: SChapter, sentences = 3): string {
  const text = c.text.replace(/\s+/g, ' ').trim();
  if (!text) return 'This chapter is empty.';
  const ss = (text.match(/[^.!?]+[.!?]+/g) ?? [text]).map((s) => s.trim());
  if (ss.length <= sentences) return ss.join(' ');
  const pick = [0, Math.floor(ss.length / 2), ss.length - 1].slice(0, sentences);
  return `${pick.map((i) => ss[i]).join(' ')}\n\n(A quick extract of the opening, middle and end. Connect an AI service for a written summary.)`;
}

export function projectContext(p: Project, maxChars = 6000): string {
  const parts: string[] = [`Story: ${p.title} (${p.genre}, ${p.status})`];
  const o = p.overview;
  const ov = Object.entries(o).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`);
  if (ov.length) parts.push(`Overview\n${ov.join('\n')}`);
  if (p.characters.length) parts.push(`Characters\n${p.characters.map((c) => `- ${c.name} (${c.kind}, ${c.role}). ${[c.trait, c.appearance, c.motivations, c.fears, c.secrets, c.backstory, c.relationships, c.arc].filter(Boolean).join(' | ')}`).join('\n')}`);
  if (p.places.length) parts.push(`World\n${p.places.map((x) => `- ${x.name} [${x.kind}]: ${x.desc}`).join('\n')}`);
  if (p.plot.length) parts.push(`Plot\n${p.plot.map((b) => `- ${b.act} ${b.title}: ${b.desc}`).join('\n')}`);
  if (p.timeline.length) parts.push(`Timeline\n${p.timeline.map((e) => `- ${e.when}: ${e.title}. ${e.desc}`).join('\n')}`);
  if (p.notes.length) parts.push(`Notes\n${p.notes.slice(0, 12).map((n) => `- ${n.text}`).join('\n')}`);
  const chap = p.chapters.filter((c) => c.text.trim()).map((c, i) => `Chapter ${i + 1} (${c.title}, ${wordCount(c.text)} words): ${c.text.replace(/\s+/g, ' ').slice(0, 700)}`);
  if (chap.length) parts.push(`Chapters\n${chap.join('\n')}`);
  return parts.join('\n\n').slice(0, maxChars);
}

export const ASSISTANT_SYSTEM =
  'You are a writing assistant inside a story-planning app. You only know the single story project given below; never use or mention any other story. ' +
  'Stay faithful to what the author has established. When something is not in the project, say so instead of inventing facts. ' +
  'Offer options and questions, never take over: the author decides. Keep answers under 200 words.';

// For open conversation: a warm, sharp creative partner that can talk about anything, like a good chat assistant.
export const CHAT_SYSTEM =
  'You are the author\'s creative writing partner inside a story app. Talk naturally, like a thoughtful friend who is also an experienced editor. ' +
  'You can chat about anything, answer questions, brainstorm freely, invent names, plots, twists, scenes, dialogue and worldbuilding, give honest feedback, ' +
  'and write passages when asked. Be specific and imaginative, not generic: give concrete options with a line of reasoning, and build on what the author just said. ' +
  'Ask a short question back when it would help. Remember the whole conversation. ' +
  'The story project below is background you may use. Never claim the project contains something it does not; when asked what the project says, stay faithful to it, ' +
  'but when asked for new ideas, be inventive. The author decides everything. Use plain text without markdown symbols such as ** or #.';
