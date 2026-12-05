import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { AiConfig, ChatMsg, aiReady, askAi, chatAi, defaultAi, loadAi } from '../lib/ai';
import { ASSISTANT_SYSTEM, CHAT_SYSTEM, chapterSummary, consistencyHints, mentions, projectContext, questionsFor, searchProject } from '../lib/storytools';
import { Project, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Msg = { id: string; from: 'me' | 'bot'; text: string; keep?: boolean };

const CHIPS = [
  ['Questions for me', 'questions'], ['Check for contradictions', 'check'], ['Summarize a chapter', 'summarize'],
  ['Brainstorm ideas', 'brainstorm'], ['Organize my notes', 'organize'], ['Who is…?', 'who'],
] as const;

export default function Assistant({ route, navigation }: NativeStackScreenProps<RootParams, 'Assistant'>) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [ai, setAi] = useState<AiConfig>(defaultAi);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollView>(null);

  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); loadAi().then(setAi); }, [pid]));
  useEffect(() => {
    if (p && msgs.length === 0) {
      setMsgs([{ id: 'hi', from: 'bot', text: `I only know "${p.title}", nothing from your other stories. I can find what you have established, spot possible contradictions, summarize chapters and ask questions to help you think. You decide what goes in the story.${aiReady(ai) ? '' : '\n\nI am working offline right now. Connect the optional AI helper in Settings for brainstorming and written summaries.'}` }]);
    }
  }, [p, ai, msgs.length]);

  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const say = (m: Omit<Msg, 'id'>) => setMsgs((x) => [...x, { id: uid(), ...m }]);

  // Free conversation with memory of everything said in this chat.
  const converse = async (text: string) => {
    const past: ChatMsg[] = msgs.filter((m) => m.id !== 'hi').slice(-14).map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: m.text }));
    return chatAi(ai, `${CHAT_SYSTEM}\n\n--- Story project ---\n${projectContext(p, 3000)}`, [...past, { role: 'user', content: text }], { temperature: 0.85, maxTokens: 1800 });
  };

  const ask = async (text: string, kind?: string) => {
    say({ from: 'me', text });
    setBusy(true);
    try {
      const k = kind ?? 'free';
      const lower = text.toLowerCase();
      // Offline answers that need no AI at all
      if (k === 'questions') {
        const q = questionsFor(p);
        say({ from: 'bot', text: q.length ? `Here are things you may want to answer:\n\n${q.map((x) => `• ${x}`).join('\n')}` : 'You have covered the basics. Try asking what could go wrong for your main character next.' });
      } else if (k === 'check') {
        const h = consistencyHints(p);
        say({ from: 'bot', text: h.length ? `Possible things to check (only you can decide if they are problems):\n\n${h.map((x) => `• ${x}`).join('\n')}` : 'I did not find anything that looks inconsistent. I can only catch simple things like missing characters, repeated dates and eye colors, so a careful read-through still matters.' });
      } else if (k === 'summarize') {
        const withText = p.chapters.map((c, i) => ({ c, i })).filter((x) => x.c.text.trim());
        if (!withText.length) say({ from: 'bot', text: 'No chapter has text yet.' });
        else {
          const num = parseInt(/chapter\s+(\d+)/i.exec(text)?.[1] ?? '', 10);
          const target = withText.find((x) => x.i + 1 === num) ?? withText[withText.length - 1];
          const local = chapterSummary(target.c);
          if (aiReady(ai)) say({ from: 'bot', text: await askAi(ai, ASSISTANT_SYSTEM, `${projectContext(p, 2500)}\n\nSummarize chapter ${target.i + 1} ("${target.c.title}") in 3 to 4 sentences:\n${target.c.text.slice(0, 5000)}`), keep: true });
          else say({ from: 'bot', text: `Chapter ${target.i + 1}, ${target.c.title}:\n\n${local}\n\nTip: ask "summarize chapter 2" for another chapter.` });
        }
      } else if (k === 'organize') {
        if (!p.notes.length) say({ from: 'bot', text: 'You have no notes yet.' });
        else if (aiReady(ai)) say({ from: 'bot', text: await askAi(ai, ASSISTANT_SYSTEM, `Group these notes into themes (characters, plot, world, to-do). Do not add new facts.\n\n${p.notes.map((n) => `- ${n.text}`).join('\n')}`), keep: true });
        else say({ from: 'bot', text: `You have ${p.notes.length} note${p.notes.length === 1 ? '' : 's'}. Most recent:\n\n${p.notes.slice(0, 5).map((n) => `• ${n.text.slice(0, 120)}`).join('\n')}\n\nConnect the AI helper to have them grouped by theme.` });
      } else if (k === 'who' || /^who (is|was)\b/.test(lower)) {
        const name = text.replace(/^who (is|was)\s*/i, '').replace(/[?.…]+$/, '').trim();
        const c = p.characters.find((x) => name && x.name.toLowerCase().includes(name.toLowerCase()));
        if (!c) say({ from: 'bot', text: name ? `I cannot find "${name}" in this story's Character Library.` : 'Type the name, for example "Who is Marcus?".' });
        else {
          const m = mentions(p, c.name.split(/\s+/)[0]);
          const bits = [`${c.name}: ${c.role || 'role not set'} (${c.kind}).`, c.age && `Age/details: ${c.age}`, c.appearance && `Looks: ${c.appearance}`, c.strengths && `Strengths: ${c.strengths}`, c.weaknesses && `Weaknesses: ${c.weaknesses}`, c.fears && `Fears: ${c.fears}`, c.motivations && `Wants: ${c.motivations}`, c.secrets && `Secrets: ${c.secrets}`, c.relationships && `Relationships: ${c.relationships}`, c.arc && `Arc: ${c.arc}`, c.trait && `Trait: ${c.trait}`].filter(Boolean);
          say({ from: 'bot', text: `${bits.join('\n')}\n\n${m.length ? `Mentioned in ${m.map((x) => `chapter ${x.index + 1} (${x.count}×)`).join(', ')}.` : 'Not mentioned in any chapter yet.'}` });
        }
      } else if (/^(what|when|where) /.test(lower) || /find|recall|mention/.test(lower)) {
        const word = text.replace(/^(what|when|where|find|recall|did|happened|about|the|is|are|was)\b\s*/gi, '').replace(/[?.]+$/, '').trim();
        const hits = searchProject(p, word.length > 2 ? word : text).slice(0, 6);
        if (aiReady(ai)) say({ from: 'bot', text: await converse(text), keep: true });
        else say({ from: 'bot', text: hits.length ? `Here is what your project says about "${word}":\n\n${hits.map((h) => `• ${h.kind}: ${h.title}\n  ${h.snippet}`).join('\n')}` : `I found nothing about "${word}" in this project.` });
      } else {
        // brainstorm and free questions need the AI helper
        if (aiReady(ai)) say({ from: 'bot', text: await converse(k === 'brainstorm' ? 'Brainstorm 5 fresh, specific directions this story could take next. Be inventive, and give a line on why each could work.' : text), keep: true });
        else {
          const q = questionsFor(p).slice(0, 4);
          say({ from: 'bot', text: `Brainstorming with fresh ideas needs the optional AI helper (Settings, then AI helper). In the meantime, these questions can open things up:\n\n${(q.length ? q : ['What is the worst thing that could happen to your main character next?', 'Who knows something the main character does not?']).map((x) => `• ${x}`).join('\n')}` });
        }
      }
    } catch (e: any) {
      say({ from: 'bot', text: e?.message ?? 'Something went wrong. Try again.' });
    }
    setBusy(false);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 100);
  };

  const keep = async (m: Msg) => {
    const next = { ...p, saved: [{ id: uid(), text: m.text, source: 'Story Assistant', createdAt: Date.now() }, ...p.saved] };
    setP(next); await saveProject(next);
    setMsgs((x) => x.map((y) => (y.id === m.id ? { ...y, keep: false } : y)));
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <View>
          <Text style={{ color: t.link, fontSize: 11, fontFamily: F.semi, letterSpacing: 1 }}>{p.title.toUpperCase()}</Text>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Story Assistant</Text>
        </View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, paddingBottom: 12 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {msgs.map((m) => (
          <View key={m.id} style={{ alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start', maxWidth: '88%', marginBottom: 12 }}>
            <View style={{ padding: 14, borderRadius: 20, backgroundColor: m.from === 'me' ? t.accent : t.card, borderBottomRightRadius: m.from === 'me' ? 6 : 20, borderBottomLeftRadius: m.from === 'bot' ? 6 : 20 }}>
              <Text style={{ color: m.from === 'me' ? t.accentText : t.text, fontSize: 14.5, lineHeight: 21, fontFamily: F.reg }}>{m.text}</Text>
            </View>
            {m.keep && (
              <Pressable onPress={() => keep(m)} style={{ alignSelf: 'flex-start', marginTop: 6, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 12, backgroundColor: t.card2 }}>
                <Text style={{ color: t.link, fontSize: 12, fontFamily: F.med }}>Keep this idea</Text>
              </Pressable>
            )}
          </View>
        ))}
        {busy && <ActivityIndicator color={t.accent} style={{ alignSelf: 'flex-start', marginLeft: 8 }} />}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
        {CHIPS.map(([label, k]) => (
          <Pressable key={k} disabled={busy} onPress={() => (k === 'who' ? setInput('Who is ') : ask(label, k))} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.card2 }}>
            <Text style={{ color: t.text, fontSize: 13, fontFamily: F.med }}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingBottom: insets.bottom + 12, paddingTop: 4 }}>
        <TextInput value={input} onChangeText={setInput} placeholder="Ask about your story" placeholderTextColor={t.muted} multiline
          style={{ flex: 1, maxHeight: 100, minHeight: 46, borderRadius: 23, backgroundColor: t.card, color: t.text, paddingHorizontal: 18, paddingVertical: 12, fontFamily: F.reg, fontSize: 15 }} />
        <Pressable disabled={busy || !input.trim()} onPress={() => { const x = input.trim(); setInput(''); ask(x); }} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: !input.trim() || busy ? 0.4 : 1 }}>
          <Text style={{ color: t.accentText, fontSize: 18 }}>↑</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
