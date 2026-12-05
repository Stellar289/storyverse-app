import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FloatSheet from '../components/FloatSheet';
import Slider from '../components/Slider';
import RichPreview from '../components/RichPreview';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, Glyph } from '../components/Icons';
import { findNewName } from '../lib/suggest';
import { loadApp } from '../lib/settings';
import { Project, addDaily, getDaily, loadProject, saveProject, uid, wordCount } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Editor'>;

export default function Editor({ route, navigation }: Props) {
  const { pid, cid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Saved automatically');
  const [suggest, setSuggest] = useState<string | null>(null);
  const [daily, setDaily] = useState(0);
  const [goal, setGoal] = useState(500);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [preview, setPreview] = useState(false);
  const [fmt, setFmt] = useState(false);
  const [ed, setEd] = useState({ size: 17, line: 1.75, serif: true });
  useEffect(() => { AsyncStorage.getItem('sv.editor').then((r) => { if (r) setEd((o) => ({ ...o, ...JSON.parse(r) })); }).catch(() => {}); }, []);
  const setEdit = (patch: Partial<{ size: number; line: number; serif: boolean }>) => setEd((o) => { const n = { ...o, ...patch }; AsyncStorage.setItem('sv.editor', JSON.stringify(n)).catch(() => {}); return n; });
  const sel = useRef({ start: 0, end: 0 });
  const [pendingSel, setPendingSel] = useState<{ start: number; end: number } | undefined>(undefined);

  const proj = useRef<Project | null>(null);
  const textRef = useRef('');
  const lastWords = useRef(0);
  const hist = useRef<string[]>(['']);
  const pos = useRef(0);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const histTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sugTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshUndo = () => { setCanUndo(pos.current > 0); setCanRedo(pos.current < hist.current.length - 1); };

  const persist = useCallback(() => {
    chain.current = chain.current.then(async () => {
      const p = proj.current;
      const ch = p?.chapters.find((c) => c.id === cid);
      if (!p || !ch) return;
      ch.text = textRef.current;
      if (ch.status === 'Planned' && ch.text) ch.status = 'Writing';
      const w = wordCount(ch.text);
      await addDaily(w - lastWords.current);
      lastWords.current = w;
      await saveProject(p);
      setStatus('Saved automatically');
      setDaily(await getDaily());
    }).catch(() => setStatus('Could not save'));
  }, [cid]);

  const runSuggest = useCallback(() => {
    const p = proj.current;
    if (!p) return;
    const known = [...p.characters.map((c) => c.name), ...p.places.map((x) => x.name)];
    setSuggest(findNewName(textRef.current, known, p.dismissed));
  }, []);

  useEffect(() => {
    (async () => {
      const p = await loadProject(pid);
      const ch = p?.chapters.find((c) => c.id === cid);
      if (!p || !ch) { navigation.goBack(); return; }
      proj.current = p;
      textRef.current = ch.text;
      lastWords.current = wordCount(ch.text);
      hist.current = [ch.text]; pos.current = 0;
      setText(ch.text); setReady(true); setDaily(await getDaily()); setGoal((await loadApp()).dailyWords);
      runSuggest();
    })();
    return () => {
      [saveTimer, histTimer, sugTimer].forEach((r) => r.current && clearTimeout(r.current));
      persist(); // save anything typed in the last moments
    };
  }, [pid, cid, navigation, persist, runSuggest]);

  const commitHist = () => {
    const cur = textRef.current;
    if (cur === hist.current[pos.current]) return;
    hist.current = [...hist.current.slice(0, pos.current + 1), cur].slice(-100);
    pos.current = hist.current.length - 1;
    refreshUndo();
  };

  const onChange = (v: string) => {
    textRef.current = v;
    setText(v);
    setStatus('Saving…');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (histTimer.current) clearTimeout(histTimer.current);
    if (sugTimer.current) clearTimeout(sugTimer.current);
    saveTimer.current = setTimeout(persist, 800);
    histTimer.current = setTimeout(commitHist, 700);
    sugTimer.current = setTimeout(runSuggest, 2000);
  };

  const jump = (to: number) => {
    textRef.current = hist.current[to];
    pos.current = to;
    setText(textRef.current);
    refreshUndo();
    persist();
  };
  const undo = () => { commitHist(); if (pos.current > 0) jump(pos.current - 1); };
  const redo = () => { if (pos.current < hist.current.length - 1) jump(pos.current + 1); };

  // Formatting helpers: wrap the selected words in markers, or prefix the current line.
  const wrap = (m: string) => {
    const { start, end } = sel.current; const v = textRef.current;
    const a = Math.min(start, end), b = Math.max(start, end);
    const chosen = v.slice(a, b);
    if (chosen.startsWith(m) && chosen.endsWith(m) && chosen.length >= 2 * m.length) {
      onChange(v.slice(0, a) + chosen.slice(m.length, chosen.length - m.length) + v.slice(b));
      setPendingSel({ start: a, end: b - 2 * m.length });
    } else {
      onChange(v.slice(0, a) + m + chosen + m + v.slice(b));
      setPendingSel(chosen ? { start: a, end: b + 2 * m.length } : { start: a + m.length, end: a + m.length });
    }
  };
  const lineStart = (prefix: string, replace: RegExp) => {
    const v = textRef.current; const at = Math.min(sel.current.start, sel.current.end);
    const ls = v.lastIndexOf('\n', at - 1) + 1;
    let le = v.indexOf('\n', at); if (le < 0) le = v.length;
    const line = v.slice(ls, le);
    const clean = line.replace(replace, '');
    const had = line.startsWith(prefix);
    onChange(v.slice(0, ls) + (had ? clean : prefix + clean) + v.slice(le));
  };
  const align = (kind: 'center' | 'right') => lineStart(`::${kind}:: `, /^::(center|right)::\s?/);

  const addCharacter = () => {
    const p = proj.current;
    if (!p || !suggest) return;
    p.characters.push({ id: uid(), name: suggest, role: `Suggested from ${p.chapters.find((c) => c.id === cid)?.title ?? 'a chapter'}`, kind: 'Supporting', trait: '', notes: '' });
    persist();
    setSuggest(null);
    setTimeout(runSuggest, 50);
  };
  const dismiss = () => {
    const p = proj.current;
    if (!p || !suggest) return;
    p.dismissed.push(suggest);
    persist();
    setSuggest(null);
    setTimeout(runSuggest, 50);
  };

  const p = proj.current;
  const idx = p ? p.chapters.findIndex((c) => c.id === cid) : 0;
  const title = p?.chapters[idx]?.title ?? '';
  const words = wordCount(text);
  const goalPct = Math.min(100, Math.round((daily / goal) * 100));
  const tool = (icon: string, label: string, on: () => void, dim?: boolean) => (
    <Pressable onPress={on} style={{ alignItems: 'center', gap: 4, opacity: dim ? 0.35 : 1 }}>
      <Glyph name={icon} color={t.text} size={20} />
      <Text style={{ fontSize: 11, color: t.muted, fontFamily: F.reg }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: t.border }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <View style={{ flex: 1, alignItems: 'center', marginHorizontal: 12 }}>
          <Text numberOfLines={1} style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Chapter {idx + 1} · {title}</Text>
          <Text style={{ color: t.link, fontSize: 12, fontFamily: F.reg }}>{status}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={() => navigation.navigate('ProjSearch', { pid })} hitSlop={12}><Glyph name="search" color={t.text} size={20} /></Pressable>
          <Pressable onPress={() => setFmt((v) => !v)} hitSlop={12} style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: fmt ? t.accent : t.card2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: fmt ? t.accentText : t.text, fontSize: 15, fontFamily: F.semi }}>Aa</Text>
          </Pressable>
        </View>
      </View>

      {ready && preview && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingTop: 24, paddingBottom: 40 }}>
          <RichPreview text={text} />
        </ScrollView>
      )}
      {ready && !preview && (
        <TextInput
          value={text}
          selection={pendingSel}
          onSelectionChange={(e) => { sel.current = e.nativeEvent.selection; if (pendingSel) setPendingSel(undefined); }}
          onChangeText={onChange}
          multiline
          scrollEnabled
          placeholder="Start writing…"
          placeholderTextColor={t.muted}
          textAlignVertical="top"
          style={{ flex: 1, paddingHorizontal: 28, paddingTop: 24, color: t.mode === 'dark' ? '#DCE6F2' : t.text, fontSize: ed.size, lineHeight: ed.size * ed.line, fontFamily: ed.serif ? F.serif : F.reg }}
        />
      )}

      {suggest && (
        <View style={{ marginHorizontal: 20, marginBottom: 12, padding: 14, borderRadius: 16, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.border }}>
          <Text style={{ color: t.link, fontSize: 12, letterSpacing: 1, fontFamily: F.semi }}>STORY SUGGESTION</Text>
          <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, fontFamily: F.reg, marginTop: 6 }}>
            We noticed a new name: {suggest}. Would you like to add it to your Character Library?
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={addCharacter} style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 14, fontFamily: F.semi }}>Add character</Text>
            </Pressable>
            <Pressable onPress={dismiss} style={{ flex: 1, height: 42, borderRadius: 12, borderWidth: 1.5, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Not now</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginHorizontal: 12, marginBottom: insets.bottom + 10, marginTop: 6, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 30, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
        {tool('undo', 'Undo', undo, !canUndo)}
        {tool('redo', 'Redo', redo, !canRedo)}
        {tool('notes', 'Notes', () => navigation.navigate('ProjNotes', { pid }))}
        {tool('assistant', 'Assistant', () => navigation.navigate('Assistant', { pid }))}
        {tool('scene', 'Scene', () => onChange(textRef.current + (textRef.current.endsWith('\n') ? '' : '\n') + '\n* * *\n\n'))}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>{words.toLocaleString()}</Text>
          <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>words · today {goalPct}%</Text>
        </View>
      </View>

      <FloatSheet
        visible={fmt}
        onClose={() => setFmt(false)}
        c={{ sheet: t.card, chip: t.card2, head: t.text, muted: t.muted, ring: t.border, border: t.border, accent: t.accent }}
        height={360}
        pages={[
          (go) => {
            const tile = (label: string, fn: () => void, st: any = {}, on = false) => (
              <Pressable key={label} onPress={fn} style={{ flex: 1, height: 58, borderRadius: 22, backgroundColor: on ? t.accent : t.card2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: on ? t.accentText : t.text, fontSize: 17, fontFamily: F.med, ...st }}>{label}</Text>
              </Pressable>
            );
            return (
              <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 14, gap: 10 }}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {tile('B', () => wrap('**'), { fontWeight: '700' })}
                  {tile('I', () => wrap('*'), { fontStyle: 'italic' })}
                  {tile('U', () => wrap('__'), { textDecorationLine: 'underline' })}
                  {tile('H1', () => lineStart('# ', /^#{1,3}\s+/))}
                  {tile('H2', () => lineStart('## ', /^#{1,3}\s+/))}
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {tile('\u2022', () => lineStart('- ', /^(-|\d+\.)\s+/))}
                  {tile('1.', () => lineStart('1. ', /^(-|\d+\.)\s+/))}
                  {tile('\u201C', () => lineStart('> ', /^>\s?/))}
                  {tile('Left', () => lineStart('', /^::(center|right)::\s?/), { fontSize: 13 })}
                  {tile('Center', () => align('center'), { fontSize: 13 })}
                  {tile('Right', () => align('right'), { fontSize: 13 })}
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable onPress={() => setPreview((v) => !v)} style={{ flex: 1, height: 62, borderRadius: 24, backgroundColor: preview ? t.accent : t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: preview ? t.accentText : t.text, fontSize: 15, fontFamily: F.semi }}>{preview ? 'Back to editing' : 'Preview'}</Text>
                  </Pressable>
                  <Pressable onPress={() => go(1)} style={{ flex: 1, height: 62, borderRadius: 24, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>Page style  ›</Text>
                  </Pressable>
                </View>
                <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center' }}>Select words first, then tap a style. Drag the handle to move this panel.</Text>
              </View>
            );
          },
          () => (
            <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 14 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {[['Serif', true], ['Sans', false]].map(([n, v]) => {
                  const on = ed.serif === v;
                  return (
                    <Pressable key={String(n)} onPress={() => setEdit({ serif: v as boolean })} style={{ flex: 1, height: 74, borderRadius: 24, backgroundColor: t.card2, borderWidth: 2.5, borderColor: on ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: t.text, fontSize: 26, fontFamily: v ? F.serif : F.reg }}>Aa</Text>
                      <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.med }}>{n}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ marginTop: 12, borderRadius: 24, backgroundColor: t.card2, paddingHorizontal: 16, paddingVertical: 8 }}>
                <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med, marginTop: 6 }}>Text size · {ed.size}</Text>
                <Slider value={(ed.size - 14) / 14} track={t.border} fill={t.accent} onChange={(v) => setEdit({ size: Math.round(14 + v * 14) })} />
                <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Line spacing</Text>
                <Slider value={(ed.line - 1.3) / 1} track={t.border} fill={t.accent} onChange={(v) => setEdit({ line: Math.round((1.3 + v) * 20) / 20 })} />
              </View>
            </View>
          ),
        ]}
      />
    </View>
  );
}
