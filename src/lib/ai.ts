// The optional AI helper. It starts on a free service that needs no key. Readers can switch to their own free
// key (Groq, Google AI Studio, OpenRouter) for more speed and privacy. Text is only sent when the reader taps a
// help button, and only to the service shown in Settings.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Entry, lookup } from './dictionary';

export type AiConfig = { enabled: boolean; provider: string; baseUrl: string; model: string; apiKey: string; endpoint?: string };

export const PROVIDERS: { name: string; baseUrl: string; model: string; keyUrl: string; keyless?: boolean; endpoint?: string }[] = [
  { name: 'Free (no key)', baseUrl: 'https://text.pollinations.ai', endpoint: 'https://text.pollinations.ai/openai', model: 'openai', keyUrl: 'https://pollinations.ai', keyless: true },
  { name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', keyUrl: 'https://console.groq.com/keys' },
  { name: 'Google AI Studio', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-flash-latest', keyUrl: 'https://aistudio.google.com/apikey' },
  { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free', keyUrl: 'https://openrouter.ai/keys' },
];

export const defaultAi: AiConfig = { enabled: true, provider: PROVIDERS[0].name, baseUrl: PROVIDERS[0].baseUrl, endpoint: PROVIDERS[0].endpoint, model: PROVIDERS[0].model, apiKey: '' };
export const isKeyless = (c: AiConfig) => !!PROVIDERS.find((p) => p.name === c.provider)?.keyless;

const KEY = 'sv.ai';

export async function loadAi(): Promise<AiConfig> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...defaultAi, ...JSON.parse(raw) } : defaultAi;
  } catch {
    return defaultAi;
  }
}

export async function saveAi(c: AiConfig) {
  await AsyncStorage.setItem(KEY, JSON.stringify(c));
}

export const aiReady = (c: AiConfig) => c.enabled && (isKeyless(c) || c.apiKey.trim().length > 8) && c.baseUrl.startsWith('https://') && !!c.model.trim();

import { NO_DASH_RULE, noDash } from './text';

export type ChatMsg = { role: 'user' | 'assistant'; content: string };

// Models to try, in order, when a service says the chosen model does not exist (a 404 is almost always that).
const FALLBACKS: Record<string, string[]> = {
  'Google AI Studio': ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-1.5-flash'],
  Groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  OpenRouter: ['meta-llama/llama-3.3-70b-instruct:free', 'deepseek/deepseek-chat-v3-0324:free', 'google/gemma-3-27b-it:free'],
};

async function errText(res: Response): Promise<string> {
  try {
    const j: any = await res.json();
    const m = j?.error?.message ?? j?.[0]?.error?.message ?? j?.message;
    return typeof m === 'string' ? m.slice(0, 160) : '';
  } catch { return ''; }
}

// A real multi-turn conversation. Opts let the caller choose how creative and how long the answer may be.
export async function chatAi(c: AiConfig, system: string, history: ChatMsg[], opts: { temperature?: number; maxTokens?: number } = {}): Promise<string> {
  const models = [c.model.trim(), ...(FALLBACKS[c.provider] ?? []).filter((m) => m !== c.model.trim())];
  let lastErr = '';
  for (let mi = 0; mi < models.length; mi++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (!isKeyless(c)) headers.Authorization = `Bearer ${c.apiKey.trim()}`;
      const res = await fetch(c.endpoint || `${c.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        signal: ctl.signal,
        headers,
        body: JSON.stringify({
          model: models[mi],
          temperature: opts.temperature ?? 0.6,
          max_tokens: opts.maxTokens ?? 1800,
          messages: [{ role: 'system', content: system + NO_DASH_RULE }, ...history],
        }),
      });
      if (res.status === 401 || res.status === 403) throw new Error('The service did not accept the key. Check it in Settings.');
      if (res.status === 429) throw new Error('The free limit was reached for now. Try again in a minute.');
      if (res.status === 404 || res.status === 400) {
        lastErr = await errText(res);
        if (mi < models.length - 1) continue; // try the next model name
        throw new Error(`The AI service could not find a working model (error ${res.status}${lastErr ? `: ${lastErr}` : ''}). Open Settings, AI helper, and pick another model.`);
      }
      if (!res.ok) throw new Error(`The AI service answered with error ${res.status}.`);
      const j = await res.json();
      const text = j?.choices?.[0]?.message?.content;
      if (typeof text !== 'string' || !text.trim()) {
        if (mi < models.length - 1) continue;
        throw new Error('The AI service sent an empty answer.');
      }
      if (mi > 0 && models[mi] !== c.model) { c.model = models[mi]; saveAi(c).catch(() => {}); } // remember what worked
      return noDash(text.trim());
    } catch (e: any) {
      if (e?.name === 'AbortError') throw new Error('The AI service took too long. Try again.');
      if (e instanceof Error && /^(The|Check)/.test(e.message)) throw e;
      throw new Error('Could not reach the AI service. Check your connection.');
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('The AI service did not answer.');
}

export async function askAi(c: AiConfig, system: string, user: string): Promise<string> {
  return chatAi(c, system, [{ role: 'user', content: user }], { temperature: 0.4, maxTokens: 1200 });
}

// ---------- passage help ----------

export type PassageMode = 'simple' | 'context' | 'analyze' | 'summarize' | 'language';

export const PASSAGE_MODES: { key: PassageMode; label: string }[] = [
  { key: 'simple', label: 'Explain simply' },
  { key: 'context', label: 'Explain the context' },
  { key: 'analyze', label: 'Analyze this passage' },
  { key: 'summarize', label: 'Summarize' },
  { key: 'language', label: 'Explain difficult language' },
];

const MODE_PROMPT: Record<PassageMode, string> = {
  simple: 'Explain this passage in plain, simple words, as if to a new reader. Keep it short.',
  context: 'Explain the context of this passage: what is likely happening, who is speaking, and why it matters in the story. Say clearly when you are unsure.',
  analyze: 'Analyze this passage: tone, imagery, word choices and what they suggest. Offer an interpretation but invite the reader to form their own.',
  summarize: 'Summarize this passage in one to three sentences.',
  language: 'List the difficult or old-fashioned words and phrases in this passage and explain each briefly.',
};

export const SYSTEM_READER =
  'You are a gentle reading companion inside a book app. Help the reader understand, never replace their own thinking. ' +
  'Be concise (under 150 words) and avoid spoilers beyond the passage.';

export type Explanation = { text: string; source: 'ai' | 'basic' };

const COMMON = new Set(('the and that have for not with you this but his from they say her she will one all would there their what out about who get which when make can like time just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us').split(' '));

function sentences(t: string): string[] {
  return (t.match(/[^.!?…]+[.!?…]+["”’']?|[^.!?…]+$/g) ?? [t]).map((s) => s.trim()).filter(Boolean);
}

export function hardWords(t: string, max = 5): string[] {
  const seen = new Set<string>();
  const words = (t.toLowerCase().match(/[a-z]{7,}/g) ?? []).filter((w) => !COMMON.has(w));
  for (const w of words.sort((a, b) => b.length - a.length)) {
    if (seen.size >= max) break;
    seen.add(w);
  }
  return [...seen];
}

// Used when no AI service is connected: honest, simple help built from the text itself.
async function basic(mode: PassageMode, passage: string, ctx: { title: string; chapterTitle: string }): Promise<Explanation> {
  const ss = sentences(passage);
  if (mode === 'summarize') {
    const freq: Record<string, number> = {};
    (passage.toLowerCase().match(/[a-z]{4,}/g) ?? []).forEach((w) => { if (!COMMON.has(w)) freq[w] = (freq[w] ?? 0) + 1; });
    const scored = ss.map((s, i) => ({ s, i, v: (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).reduce((n, w) => n + (freq[w] ?? 0), 0) / Math.max(6, s.split(/\s+/).length) }));
    const pick = scored.sort((a, b) => b.v - a.v).slice(0, Math.min(2, ss.length)).sort((a, b) => a.i - b.i).map((x) => x.s);
    return { text: `${pick.join(' ')}\n\nThis short summary picks the key sentences. Turn on the AI helper in Settings for a written summary.`, source: 'basic' };
  }
  if (mode === 'language' || mode === 'simple') {
    const words = hardWords(passage, 5);
    const lines: string[] = [];
    for (const w of words) {
      const r = await lookup(w);
      const d = r.entry?.meanings[0]?.defs[0]?.def;
      if (d) lines.push(`${w}: ${d}`);
    }
    const head = mode === 'simple' ? `This passage has ${ss.length} sentence${ss.length === 1 ? '' : 's'}. Here are the harder words:` : 'Harder words in this passage:';
    return { text: lines.length ? `${head}\n\n${lines.join('\n\n')}\n\nTurn on the AI helper in Settings for a full explanation.` : 'No difficult words were found here. Turn on the AI helper in Settings for a full explanation.', source: 'basic' };
  }
  if (mode === 'analyze') {
    const wc = passage.split(/\s+/).length;
    const avg = Math.round(wc / Math.max(1, ss.length));
    const names = [...new Set(passage.match(/\b[A-Z][a-z]{2,}\b/g) ?? [])].filter((w) => !COMMON.has(w.toLowerCase())).slice(0, 6);
    return {
      text: `${wc} words in ${ss.length} sentence${ss.length === 1 ? '' : 's'}, about ${avg} words per sentence${avg > 22 ? ' (long, flowing sentences)' : avg < 10 ? ' (short, quick sentences)' : ''}.${names.length ? `\nNames and places: ${names.join(', ')}.` : ''}\n\nFor an interpretation of tone and imagery, connect an AI service in Settings.`,
      source: 'basic',
    };
  }
  return { text: `This passage is from "${ctx.title}", ${ctx.chapterTitle}.\n\nFor an explanation of what is happening and why, connect an AI service in Settings.`, source: 'basic' };
}

export async function explainPassage(
  c: AiConfig, mode: PassageMode, passage: string, ctx: { title: string; author: string; chapterTitle: string; before?: string },
): Promise<Explanation> {
  if (!aiReady(c)) return basic(mode, passage, ctx);
  const user = `Book: ${ctx.title} by ${ctx.author}\nChapter: ${ctx.chapterTitle}\n${ctx.before ? `Text just before:\n${ctx.before.slice(-600)}\n\n` : ''}Passage:\n${passage.slice(0, 2500)}\n\nTask: ${MODE_PROMPT[mode]}`;
  return { text: await askAi(c, SYSTEM_READER, user), source: 'ai' };
}

export async function explainWord(c: AiConfig, word: string, sentence: string, ctx: { title: string }): Promise<Explanation> {
  if (!aiReady(c)) {
    const r = await lookup(word);
    const m = r.entry?.meanings[0];
    return { text: m ? `${word} (${m.pos}): ${m.defs[0]?.def}\n\nTurn on the AI helper in Settings to see how the word works in this exact sentence.` : 'No explanation is available offline. Turn on the AI helper in Settings.', source: 'basic' };
  }
  const text = await askAi(c, SYSTEM_READER, `Book: ${ctx.title}\nSentence: ${sentence.slice(0, 500)}\n\nExplain what the word "${word}" means in this sentence, in two short sentences.`);
  return { text, source: 'ai' };
}

export type { Entry };
