import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiConfig, Explanation, PASSAGE_MODES, PassageMode, explainPassage, explainWord } from '../lib/ai';
import { Entry, cleanWord, lookup } from '../lib/dictionary';
import { Note, addNote, loadVocab, removeWord, saveWord } from '../lib/store';
import { F, ReaderTheme } from '../theme';

type Props = {
  visible: boolean;
  paragraph: string;
  before?: string;
  th: ReaderTheme;
  ai: AiConfig;
  book: { id: string; title: string; author: string };
  chapter: { index: number; title: string };
  initialTab?: 'passage' | 'words';
  initialWord?: string;
  autoRun?: PassageMode;
  onClose: () => void;
  onSaved?: (msg: string) => void;
};

const split = (p: string) => (p.match(/[^.!?…]+[.!?…]+["”’']?|[^.!?…]+$/g) ?? [p]).map((s) => s.trim()).filter(Boolean);

export default function SelectionSheet({ visible, paragraph, before, th, ai, book, chapter, initialTab = 'passage', initialWord, autoRun, onClose, onSaved }: Props) {
  const insets = useSafeAreaInsets();
  const sentences = useMemo(() => split(paragraph), [paragraph]);
  const [tab, setTab] = useState<'passage' | 'words'>('passage');
  const [picked, setPicked] = useState<number[]>([]);
  const [expl, setExpl] = useState<Explanation | null>(null);
  const [mode, setMode] = useState<PassageMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [word, setWord] = useState('');
  const [entry, setEntry] = useState<Entry | null>(null);
  const [wState, setWState] = useState<'idle' | 'loading' | 'none' | 'offline'>('idle');
  const [wordExp, setWordExp] = useState<Explanation | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    setTab(initialTab); setPicked([]); setExpl(null); setMode(null); setErr(''); setNote(''); setWord(''); setEntry(null); setWState('idle'); setWordExp(null);
    loadVocab().then((v) => setSaved(v.map((x) => x.word.toLowerCase())));
    if (initialWord) pickWord(initialWord);
    if (autoRun) run(autoRun);
    return () => { Speech.stop(); };
  }, [visible, paragraph]);

  const passage = picked.length ? picked.sort((a, b) => a - b).map((i) => sentences[i]).join(' ') : paragraph;

  const run = async (m: PassageMode) => {
    setMode(m); setBusy(true); setErr(''); setExpl(null);
    try {
      setExpl(await explainPassage(ai, m, passage, { title: book.title, author: book.author, chapterTitle: chapter.title, before }));
    } catch (e: any) {
      setErr(e?.message ?? 'Something went wrong.');
    }
    setBusy(false);
  };

  const store = async (kind: Note['kind'], withNote?: string) => {
    await addNote({ bookId: book.id, bookTitle: book.title, chapter: chapter.index, chapterTitle: chapter.title, kind, text: passage, note: withNote?.trim() || undefined });
    onSaved?.(kind === 'quote' ? 'Quote saved' : kind === 'favorite' ? 'Added to favorite passages' : 'Note saved');
    if (kind === 'note') setNote('');
  };

  const pickWord = async (w: string) => {
    const c = cleanWord(w);
    if (!c) return;
    setWord(c); setEntry(null); setWordExp(null); setWState('loading');
    const r = await lookup(c);
    setEntry(r.entry);
    setWState(r.entry ? 'idle' : r.offline ? 'offline' : 'none');
  };

  const toggleSave = async () => {
    const m = entry?.meanings[0];
    if (saved.includes(word)) {
      await removeWord(word);
      setSaved(saved.filter((x) => x !== word));
      return;
    }
    await saveWord({
      word, phonetic: entry?.phonetic, definition: m?.defs[0]?.def ?? '', partOfSpeech: m?.pos, example: m?.defs[0]?.example,
      synonyms: m?.synonyms ?? [], context: sentences.find((s) => s.toLowerCase().includes(word)) ?? paragraph.slice(0, 160), bookTitle: book.title,
    });
    setSaved([...saved, word]);
    onSaved?.('Word saved to your vocabulary');
  };

  const explainThisWord = async () => {
    setBusy(true); setErr('');
    try {
      const s = sentences.find((x) => x.toLowerCase().includes(word)) ?? paragraph;
      setWordExp(await explainWord(ai, word, s, { title: book.title }));
    } catch (e: any) { setErr(e?.message ?? 'Something went wrong.'); }
    setBusy(false);
  };

  const words = useMemo(() => [...new Set(paragraph.split(/\s+/).map(cleanWord).filter((w) => w.length > 2))].slice(0, 60), [paragraph]);

  const chip = (on: boolean) => ({ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: on ? th.btn : th.chip });
  const label = { color: th.label, fontSize: 11, letterSpacing: 1, fontFamily: F.semi, marginTop: 16, marginBottom: 8 } as const;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} onPress={onClose} />
      <View style={{ height: '82%', marginHorizontal: 10, marginBottom: insets.bottom + 10, backgroundColor: th.sheet, borderRadius: 32, borderWidth: 1, borderColor: th.border, paddingTop: 16, paddingBottom: 8, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }}>
          <Pressable onPress={onClose} hitSlop={12} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: th.chip, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: th.head, fontSize: 20, marginTop: -2 }}>‹</Text>
          </Pressable>
          <Text style={{ color: th.head, fontFamily: F.semi, fontSize: 17, marginLeft: 12 }}>{tab === 'words' ? 'Word meaning' : 'Understand this passage'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 14 }}>
          {(['passage', 'words'] as const).map((k) => (
            <Pressable key={k} onPress={() => setTab(k)} style={chip(tab === k)}>
              <Text style={{ color: tab === k ? th.btnText : th.head, fontFamily: F.med, fontSize: 13 }}>{k === 'passage' ? 'Passage' : 'Words'}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
          {tab === 'passage' ? (
            <>
              <Text style={label}>TAP SENTENCES TO CHOOSE THEM (OR USE THE WHOLE PARAGRAPH)</Text>
              <View style={{ backgroundColor: th.chip, borderRadius: 16, padding: 14 }}>
                <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 24, color: th.text }}>
                  {sentences.map((s, i) => (
                    <Text key={i} onPress={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
                      style={{ backgroundColor: picked.includes(i) ? th.accent + '55' : 'transparent' }}>
                      {s + ' '}
                    </Text>
                  ))}
                </Text>
              </View>
              <Text style={label}>HELP ME UNDERSTAND</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {PASSAGE_MODES.map((m) => (
                  <Pressable key={m.key} onPress={() => run(m.key)} style={chip(mode === m.key)}>
                    <Text style={{ color: mode === m.key ? th.btnText : th.head, fontFamily: F.med, fontSize: 13 }}>{m.label}</Text>
                  </Pressable>
                ))}
              </View>
              {busy && <ActivityIndicator style={{ marginTop: 16 }} color={th.accent} />}
              {err ? <Text style={{ color: '#E5604D', marginTop: 14, fontFamily: F.reg, fontSize: 13 }}>{err}</Text> : null}
              {expl && (
                <View style={{ marginTop: 14, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: th.border }}>
                  <Text style={{ color: th.text, fontSize: 14.5, lineHeight: 22, fontFamily: F.reg }}>{expl.text}</Text>
                  <Text style={{ color: th.muted, fontSize: 11, marginTop: 10, fontFamily: F.reg }}>
                    {expl.source === 'ai' ? 'AI help. A starting point for your own reading, not the final word.' : 'Basic help that works offline.'}
                  </Text>
                </View>
              )}
              <Text style={label}>KEEP IT</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => store('quote')} style={chip(false)}><Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>Save quote</Text></Pressable>
                <Pressable onPress={() => store('favorite')} style={chip(false)}><Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>♥ Favorite</Text></Pressable>
              </View>
              <TextInput
                value={note} onChangeText={setNote} multiline placeholder="Write your own thoughts about this passage…" placeholderTextColor={th.muted}
                style={{ marginTop: 12, minHeight: 70, borderRadius: 14, borderWidth: 1, borderColor: th.border, color: th.head, padding: 12, fontFamily: F.reg, fontSize: 14, textAlignVertical: 'top' }}
              />
              <Pressable disabled={!note.trim()} onPress={() => store('note', note)} style={{ marginTop: 10, alignSelf: 'flex-start', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: th.btn, opacity: note.trim() ? 1 : 0.4 }}>
                <Text style={{ color: th.btnText, fontFamily: F.semi, fontSize: 13 }}>Save note</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={label}>TAP A WORD</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {words.map((w) => (
                  <Pressable key={w} onPress={() => pickWord(w)} style={chip(word === w)}>
                    <Text style={{ color: word === w ? th.btnText : th.head, fontFamily: F.reg, fontSize: 14 }}>{w}</Text>
                  </Pressable>
                ))}
              </View>
              {wState === 'loading' && <ActivityIndicator style={{ marginTop: 16 }} color={th.accent} />}
              {wState === 'none' && <Text style={{ color: th.muted, marginTop: 16, fontFamily: F.reg }}>No definition found for "{word}".</Text>}
              {wState === 'offline' && <Text style={{ color: th.muted, marginTop: 16, fontFamily: F.reg }}>This word has not been looked up before, so it needs a connection. Words you look up once keep working offline.</Text>}
              {word !== '' && wState === 'idle' && entry && (
                <View style={{ marginTop: 16, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: th.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: th.head, fontSize: 22, fontFamily: F.serifMed }}>{entry.word}</Text>
                      {entry.phonetic ? <Text style={{ color: th.muted, fontFamily: F.reg, marginTop: 2 }}>{entry.phonetic}</Text> : null}
                    </View>
                    <Pressable onPress={() => Speech.speak(entry.word, { language: 'en-US' })} style={chip(false)}>
                      <Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>Pronounce</Text>
                    </Pressable>
                  </View>
                  {entry.meanings.map((m, i) => (
                    <View key={i} style={{ marginTop: 14 }}>
                      <Text style={{ color: th.label, fontFamily: F.semi, fontSize: 12 }}>{m.pos.toUpperCase()}</Text>
                      {m.defs.map((d, j) => (
                        <View key={j} style={{ marginTop: 6 }}>
                          <Text style={{ color: th.text, fontFamily: F.reg, fontSize: 14.5, lineHeight: 21 }}>{j + 1}. {d.def}</Text>
                          {d.example ? <Text style={{ color: th.muted, fontFamily: F.reg, fontSize: 13, fontStyle: 'italic', marginTop: 2 }}>“{d.example}”</Text> : null}
                        </View>
                      ))}
                      {m.synonyms.length > 0 && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                          <Text style={{ color: th.muted, fontFamily: F.reg, fontSize: 12, alignSelf: 'center' }}>Synonyms:</Text>
                          {m.synonyms.map((s) => (
                            <Pressable key={s} onPress={() => pickWord(s)} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: th.chip }}>
                              <Text style={{ color: th.head, fontFamily: F.reg, fontSize: 12 }}>{s}</Text>
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                    <Pressable onPress={toggleSave} style={chip(saved.includes(word))}>
                      <Text style={{ color: saved.includes(word) ? th.btnText : th.head, fontFamily: F.med, fontSize: 13 }}>{saved.includes(word) ? '✓ Saved' : 'Save word'}</Text>
                    </Pressable>
                    <Pressable onPress={explainThisWord} style={chip(false)}>
                      <Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>Explain in this sentence</Text>
                    </Pressable>
                  </View>
                  {busy && <ActivityIndicator style={{ marginTop: 12 }} color={th.accent} />}
                  {wordExp && <Text style={{ color: th.text, marginTop: 12, fontFamily: F.reg, fontSize: 14, lineHeight: 21 }}>{wordExp.text}</Text>}
                  {err ? <Text style={{ color: '#E5604D', marginTop: 10, fontFamily: F.reg, fontSize: 13 }}>{err}</Text> : null}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
