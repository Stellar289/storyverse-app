import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, FlatList, ImageBackground, Modal, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView,
  StatusBar, Text, TextInput, View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '../components/Slider';
import SelectionSheet from '../components/SelectionSheet';
import SelectableParagraph, { PillAction } from '../components/SelectableParagraph';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { BackIcon, BookmarkIcon, MarkerIcon, SearchIcon } from '../components/Icons';
import { AiConfig, defaultAi, loadAi } from '../lib/ai';
import {
  Book, Chapter, MARKER_COLORS, Marker, ReaderSettings, addReadingMinutes, defaultSettings, loadBooks, loadChapters,
  loadSettings, saveSettings, updateBook,
} from '../lib/store';
import { F, ReaderThemeKey, readerThemes, resolveReader } from '../theme';
import { RootParams } from '../navTypes';

type Props = NativeStackScreenProps<RootParams, 'Reader'>;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const bodyFont = (f: ReaderSettings['font'], w: ReaderSettings['weight']) => {
  if (f === 'Literata') return w === 'Regular' ? 'Literata_400Regular' : 'Literata_500Medium';
  if (f === 'Rubik') return w === 'Regular' ? 'Rubik_400Regular' : w === 'Medium' ? 'Rubik_500Medium' : 'Rubik_600SemiBold';
  if (f === 'Sans') return Platform.select({ android: 'sans-serif', default: 'Helvetica' });
  return Platform.select({ android: 'serif', default: 'Georgia' });
};
const FONTS: ReaderSettings['font'][] = ['Literata', 'Rubik', 'Serif', 'Sans'];
const WEIGHTS: ReaderSettings['weight'][] = ['Regular', 'Medium', 'Bold'];
const THEME_KEYS: ReaderThemeKey[] = ['paper', 'classic', 'sepia', 'night', 'midnight', 'custom'];
const SWATCH_BG = ['#14213D', '#1B3A2F', '#3B1E2E', '#2A2A2A', '#F2E8CF', '#DDE7F0'];
const SWATCH_TEXT = ['#F1F1F1', '#F5E6C8', '#FFD9B0', '#1B1B1B', '#3B2F1E', '#7AD3F7'];

type Hit = { ch: number; para: number; snippet: string };

export default function Reader({ route, navigation }: Props) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [idx, setIdx] = useState(0);
  const [frac, setFrac] = useState(0);
  const [settings, setSettings] = useState<ReaderSettings>(defaultSettings);
  const [ai, setAi] = useState<AiConfig>(defaultAi);
  const [panel, setPanel] = useState(false);
  const [toc, setToc] = useState(false);
  const [find, setFind] = useState(false);
  const [query, setQuery] = useState('');
  const [marks, setMarks] = useState<Book['bookmarks']>([]);
  const [selPara, setSelPara] = useState<number | null>(null);
  const [selText, setSelText] = useState('');
  const [selFirst, setSelFirst] = useState('');
  const [sheet, setSheet] = useState<null | { tab: 'passage' | 'words'; word?: string; run?: 'simple' }>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [mList, setMList] = useState(false);
  const [mLabel, setMLabel] = useState('');
  const [listening, setListening] = useState(false);
  const listenRef = useRef(false);
  const stopListen = () => { listenRef.current = false; setListening(false); Speech.stop(); };
  const listenFrom = (start: number) => {
    const paras = chapters[idx]?.paras ?? [];
    listenRef.current = true; setListening(true);
    const next = (i: number) => {
      if (!listenRef.current || i >= paras.length) { listenRef.current = false; setListening(false); return; }
      Speech.speak(paras[i], { onDone: () => next(i + 1), onStopped: () => {}, onError: () => stopListen() });
    };
    next(start);
  };
  useEffect(() => () => { listenRef.current = false; Speech.stop(); }, []);
  const [toast, setToast] = useState('');
  const [chrome, setChrome] = useState(true);

  const scrollRef = useRef<ScrollView>(null);
  const pending = useRef<number | null>(null);
  const dims = useRef({ content: 0, layout: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ idx: 0, frac: 0, total: 1, loaded: false });
  const started = useRef(Date.now());

  const th = resolveReader(settings);
  const dark = th.dark;

  const save = useCallback(() => {
    if (!latest.current.loaded) return;
    const { idx: i, frac: f, total } = latest.current;
    updateBook(id, {
      chapter: i, scroll: f, lastReadAt: Date.now(),
      ...(i >= total - 1 && f > 0.97 ? { finished: true } : {}),
    });
  }, [id]);

  useEffect(() => {
    (async () => {
      const [books, s, a] = await Promise.all([loadBooks(), loadSettings(), loadAi()]);
      const b = books.find((x) => x.id === id);
      if (!b) { navigation.goBack(); return; }
      if (b.comicPages) { navigation.replace('Comic', { id }); return; }
      const ch = await loadChapters(id);
      setSettings({ ...defaultSettings, ...s });
      setAi(a);
      setBook(b); setChapters(ch); setMarks(b.bookmarks ?? []); setMarkers(b.markers ?? []);
      setIdx(b.chapter); setFrac(b.scroll);
      pending.current = b.scroll;
      latest.current = { idx: b.chapter, frac: b.scroll, total: ch.length, loaded: true };
    })();
  }, [id, navigation]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    const mins = (Date.now() - started.current) / 60000;
    if (mins > 0.2) addReadingMinutes(mins);
  }, []);
  useEffect(() => () => { save(); }, [save]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const schedule = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const range = dims.current.content - dims.current.layout;
    const f = range > 0 ? clamp(e.nativeEvent.contentOffset.y / range) : 0;
    latest.current.frac = f;
    setFrac(f);
    schedule();
  };

  const goTo = (n: number, at = 0) => {
    if (n < 0 || n >= chapters.length) return;
    pending.current = at;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    latest.current.idx = n; latest.current.frac = at;
    setIdx(n); setFrac(at);
    schedule();
  };

  const changeSettings = (patch: Partial<ReaderSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const pickImage = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.[0]) return;
      const dest = `${FileSystem.documentDirectory}reader-bg-${Date.now()}.jpg`;
      await FileSystem.copyAsync({ from: r.assets[0].uri, to: dest });
      changeSettings({ bgImage: dest, theme: 'custom' });
    } catch {
      Alert.alert('Could not use that picture', 'Please try another image.');
    }
  };

  const hasMark = marks.some((m) => m.chapter === idx);
  const toggleMark = () => {
    const next = hasMark ? marks.filter((m) => m.chapter !== idx) : [...marks, { chapter: idx, scroll: frac }];
    setMarks(next);
    updateBook(id, { bookmarks: next });
    setToast(hasMark ? 'Bookmark removed' : 'Bookmark added');
  };

  const saveMarkers = (next: Marker[]) => { setMarkers(next); updateBook(id, { markers: next }); };
  const markerAt = (c: number, p: number) => markers.find((m) => m.chapter === c && m.para === p);
  const setMarker = (para: number, color: string | null) => {
    const old = markerAt(idx, para);
    let next = markers.filter((m) => m !== old);
    if (color) {
      next = [...next, { id: `${Date.now()}`, chapter: idx, para, color, label: mLabel.trim() || old?.label, text: (selText || chapters[idx]?.paras[para] || '').slice(0, 220), createdAt: Date.now() }];
    }
    saveMarkers(next);
    setToast(color ? 'Marker saved' : 'Marker removed');
    setMenu(null); setMLabel(''); clearSel();
  };

  const clearSel = () => { setSelPara(null); setSelText(''); setSelFirst(''); };
  const onPill = (a: PillAction) => {
    if (selPara === null) return;
    const single = selText.trim().split(/\s+/).length === 1;
    if (a === 'close') clearSel();
    else if (a === 'mark') { setMLabel(markerAt(idx, selPara)?.label ?? ''); setMenu(selPara); }
    else if (a === 'meaning') setSheet({ tab: 'words', word: single ? selFirst : undefined });
    else if (a === 'explain') setSheet({ tab: 'passage' });
    else if (a === 'copy') { Clipboard.setStringAsync(selText || ch.paras[selPara] || ''); setToast('Copied'); }
    else if (a === 'listen') {
      Speech.stop();
      Speech.speak(selText || ch.paras[selPara] || '');
      setToast('Listening…');
    }
  };

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: Hit[] = [];
    for (let c = 0; c < chapters.length && out.length < 80; c++) {
      const ps = chapters[c].paras;
      for (let p = 0; p < ps.length && out.length < 80; p++) {
        const at = ps[p].toLowerCase().indexOf(q);
        if (at >= 0) out.push({ ch: c, para: p, snippet: (at > 40 ? '…' : '') + ps[p].slice(Math.max(0, at - 40), at + 90) + '…' });
      }
    }
    return out;
  }, [query, chapters]);

  if (!book || !chapters.length) {
    return <View style={{ flex: 1, backgroundColor: th.bg }} />;
  }

  const ch = chapters[idx];
  const percent = Math.round(((idx + frac) / chapters.length) * 100);
  const size = settings.fontSize;
  const font = bodyFont(settings.font, settings.weight);
  const boldish = settings.weight === 'Bold' && (settings.font === 'Serif' || settings.font === 'Sans');
  const showImage = settings.theme === 'custom' && !!settings.bgImage;
  const accentOn = th.accent;

  const content = (
    <>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={th.bg} />
      {chrome && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 6, backgroundColor: showImage ? th.bar : 'transparent' }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={th.head} /></Pressable>
          <Pressable onPress={() => setToc(true)} style={{ flex: 1, marginHorizontal: 12 }}>
            <Text numberOfLines={1} style={{ color: th.head, fontSize: 14, fontFamily: F.med, textAlign: 'center' }}>{book.title}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
            <Pressable onPress={() => setFind(true)} hitSlop={10}><SearchIcon color={th.head} /></Pressable>
            <Pressable onPress={() => setMList(true)} hitSlop={10}><MarkerIcon color={th.head} active={markers.length > 0} /></Pressable>
            <Pressable onPress={toggleMark} hitSlop={10}><BookmarkIcon color={th.head} filled={hasMark} /></Pressable>
            <Pressable onPress={() => setPanel(true)} hitSlop={10}>
              <Text style={{ color: accentOn, fontSize: 16, fontFamily: F.med }}>Aa</Text>
            </Pressable>
          </View>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={64}
        onLayout={(e) => { dims.current.layout = e.nativeEvent.layout.height; }}
        onContentSizeChange={(_, h) => {
          dims.current.content = h;
          if (pending.current !== null && dims.current.layout > 0) {
            const range = Math.max(0, h - dims.current.layout);
            scrollRef.current?.scrollTo({ y: pending.current * range, animated: false });
            pending.current = null;
          }
        }}
        contentContainerStyle={{ paddingHorizontal: 28, paddingTop: chrome ? 20 : insets.top + 20, paddingBottom: 160 }}
      >
        <Text style={{ color: th.label, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', fontFamily: F.reg }}>
          Chapter {idx + 1}
        </Text>
        <Text style={{ color: th.head, fontSize: 26, lineHeight: 31, fontFamily: F.serifMed, marginTop: 8, marginBottom: 22 }}>
          {ch.title}
        </Text>
        {ch.paras.map((p, i) => (
          <View key={i} style={{ marginBottom: settings.paraSpacing, zIndex: selPara === i ? 5 : 0 }}>
            <SelectableParagraph
              text={p}
              th={th}
              active={selPara === i}
              tint={markerAt(idx, i)?.color}
              onTap={() => { if (selPara !== null) clearSel(); else setChrome((c) => !c); }}
              onLongPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setSelPara(i); setSelText(''); setSelFirst(''); setChrome(false); }}
              onSelect={(t, f) => { setSelText(t); setSelFirst(f); }}
              onAction={onPill}
              textStyle={{
                color: th.text, opacity: settings.opacity, fontSize: size, lineHeight: size * settings.lineHeight,
                fontFamily: font, fontWeight: boldish ? '700' : undefined,
              }}
            />
          </View>
        ))}
        <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg, textAlign: 'center', marginTop: 8 }}>
          Press and hold a paragraph, then drag across the words you want
        </Text>
      </ScrollView>

      {chrome && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 16, paddingBottom: insets.bottom + 16, backgroundColor: th.bar, borderTopWidth: 1, borderTopColor: th.border }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: th.track }}>
            <View style={{ width: `${percent}%`, height: 4, borderRadius: 2, backgroundColor: th.fill }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
            <Pressable onPress={() => goTo(idx - 1)} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: th.ring, alignItems: 'center', justifyContent: 'center', opacity: idx === 0 ? 0.4 : 1 }}>
              <Text style={{ color: th.head, fontSize: 20 }}>‹</Text>
            </Pressable>
            <Text style={{ color: th.muted, fontSize: 13, fontFamily: F.reg }}>
              Chapter {idx + 1} of {chapters.length} · {percent}%
            </Text>
            <Pressable onPress={() => goTo(idx + 1)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: th.btn, alignItems: 'center', justifyContent: 'center', opacity: idx >= chapters.length - 1 ? 0.4 : 1 }}>
              <Text style={{ color: th.btnText, fontSize: 20 }}>›</Text>
            </Pressable>
          </View>
        </View>
      )}

      {listening ? (
        <Pressable onPress={stopListen} style={{ position: 'absolute', alignSelf: 'center', top: insets.top + 60, backgroundColor: th.btn, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 10 }}>
          <Text style={{ color: th.btnText, fontFamily: F.semi, fontSize: 13 }}>Listening · tap to stop</Text>
        </Pressable>
      ) : null}

      {toast ? (
        <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', bottom: insets.bottom + 110, backgroundColor: th.sheet, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 1, borderColor: th.border }}>
          <Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>{toast}</Text>
        </View>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      {showImage ? (
        <ImageBackground source={{ uri: settings.bgImage }} resizeMode="cover" style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: `rgba(0,0,0,${settings.bgDim})` }}>{content}</View>
        </ImageBackground>
      ) : content}

      {/* Press and hold menu: markers and word help */}
      <Modal visible={menu !== null} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable onPress={() => setMenu(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: th.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: insets.bottom + 20 }}>
            <Text numberOfLines={2} style={{ color: th.muted, fontFamily: F.reg, fontSize: 13, lineHeight: 18 }}>{menu !== null ? ch.paras[menu] : ''}</Text>
            <Text style={{ color: th.label, fontFamily: F.med, fontSize: 12, letterSpacing: 1, marginTop: 16 }}>MARK THIS PART</Text>
            <TextInput value={mLabel} onChangeText={setMLabel} placeholder="Add a label (optional)" placeholderTextColor={th.muted}
              style={{ marginTop: 10, height: 44, borderRadius: 14, backgroundColor: th.chip, color: th.head, paddingHorizontal: 14, fontFamily: F.reg, fontSize: 14 }} />
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 14, alignItems: 'center' }}>
              {MARKER_COLORS.map((c) => (
                <Pressable key={c} onPress={() => menu !== null && setMarker(menu, c)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, borderWidth: menu !== null && markerAt(idx, menu)?.color === c ? 3 : 0, borderColor: th.head }} />
              ))}
              {menu !== null && markerAt(idx, menu) ? (
                <Pressable onPress={() => setMarker(menu, null)} style={{ marginLeft: 'auto' }}><Text style={{ color: th.label, fontFamily: F.med, fontSize: 13 }}>Remove</Text></Pressable>
              ) : null}
            </View>
            <Pressable onPress={() => { const m = menu; setMenu(null); if (m !== null) listenFrom(m); }} style={{ marginTop: 16, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: th.ring, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: th.head, fontFamily: F.med, fontSize: 14 }}>Listen from here</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* All markers in this book */}
      <Modal visible={mList} animationType="slide" onRequestClose={() => setMList(false)}>
        <View style={{ flex: 1, backgroundColor: th.bg, paddingTop: insets.top + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
            <Pressable onPress={() => setMList(false)} hitSlop={12}><BackIcon color={th.head} /></Pressable>
            <View>
              <Text style={{ color: th.head, fontSize: 20, fontFamily: F.semi }}>Markers</Text>
              <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg }}>{markers.length} marked {markers.length === 1 ? 'part' : 'parts'} · {marks.length} bookmarks</Text>
            </View>
          </View>
          <FlatList
            data={[...markers].sort((a, b) => a.chapter - b.chapter || a.para - b.para)}
            keyExtractor={(m) => m.id}
            ListEmptyComponent={<Text style={{ color: th.muted, fontFamily: F.reg, textAlign: 'center', marginTop: 50, paddingHorizontal: 40, lineHeight: 20 }}>Nothing marked yet. Press and hold a paragraph while reading to mark it.</Text>}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => { setMList(false); goTo(item.chapter, chapters[item.chapter]?.paras.length ? item.para / chapters[item.chapter].paras.length : 0); }}
                style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: th.border }}>
                <View style={{ width: 5, borderRadius: 3, backgroundColor: item.color }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: th.label, fontFamily: F.med, fontSize: 12 }}>Chapter {item.chapter + 1}{item.label ? ` · ${item.label}` : ''}</Text>
                  <Text numberOfLines={3} style={{ color: th.text, fontFamily: F.reg, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{item.text}</Text>
                </View>
              </Pressable>
            )}
          />
        </View>
      </Modal>

      {/* Press and hold: words, passage help, notes */}
      <SelectionSheet
        visible={sheet !== null}
        paragraph={selPara !== null ? selText || ch.paras[selPara] || '' : ''}
        before={selPara !== null && selPara > 0 ? ch.paras[selPara - 1] : undefined}
        th={th}
        ai={ai}
        book={{ id: book.id, title: book.title, author: book.author }}
        chapter={{ index: idx, title: ch.title }}
        initialTab={sheet?.tab}
        initialWord={sheet?.word}
        onClose={() => { setSheet(null); clearSel(); }}
        onSaved={(m) => setToast(m)}
      />

      {/* Reader settings */}
      <Modal visible={panel} transparent animationType="slide" onRequestClose={() => setPanel(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setPanel(false)} />
        <View style={{ maxHeight: '85%', backgroundColor: th.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: th.ring, alignSelf: 'center' }} />
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 12 }}>
            <Text style={[lbl, { color: th.label }]}>THEME</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {THEME_KEYS.map((k) => {
                const r = k === 'custom' ? resolveReader(settings) : readerThemes[k];
                const bg = k === 'custom' ? settings.customBg : r.bg;
                const on = settings.theme === k;
                return (
                  <Pressable key={k} onPress={() => changeSettings({ theme: k })} style={{ width: '29%', alignItems: 'center' }}>
                    <View style={{ height: 46, alignSelf: 'stretch', borderRadius: 12, backgroundColor: bg, borderWidth: 2, borderColor: on ? th.accent : th.border, marginBottom: 6, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: k === 'custom' ? settings.customText : r.text, fontFamily: F.serif, fontSize: 16 }}>Aa</Text>
                    </View>
                    <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg }}>{r.name}</Text>
                  </Pressable>
                );
              })}
            </View>

            {settings.theme === 'custom' && (
              <>
                <Text style={[lbl, { color: th.label }]}>PERSONAL COLORS</Text>
                <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg, marginBottom: 6 }}>Page</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {SWATCH_BG.map((c) => (
                    <Pressable key={c} onPress={() => changeSettings({ customBg: c, bgImage: undefined })} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 2, borderColor: settings.customBg === c && !settings.bgImage ? th.accent : th.border }} />
                  ))}
                </View>
                <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg, marginTop: 12, marginBottom: 6 }}>Text</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {SWATCH_TEXT.map((c) => (
                    <Pressable key={c} onPress={() => changeSettings({ customText: c })} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 2, borderColor: settings.customText === c ? th.accent : th.border }} />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <Pressable onPress={pickImage} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: th.btn }}>
                    <Text style={{ color: th.btnText, fontFamily: F.semi, fontSize: 13 }}>{settings.bgImage ? 'Change picture' : 'Use a picture'}</Text>
                  </Pressable>
                  {settings.bgImage ? (
                    <Pressable onPress={() => changeSettings({ bgImage: undefined })} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: th.chip }}>
                      <Text style={{ color: th.head, fontFamily: F.med, fontSize: 13 }}>Remove</Text>
                    </Pressable>
                  ) : null}
                </View>
                {settings.bgImage ? (
                  <>
                    <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg, marginTop: 12 }}>Darken picture</Text>
                    <Slider value={settings.bgDim / 0.85} track={th.track} fill={th.fill} onChange={(v) => changeSettings({ bgDim: Math.round(v * 0.85 * 100) / 100 })} />
                  </>
                ) : null}
              </>
            )}

            <Text style={[lbl, { color: th.label }]}>FONT</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {FONTS.map((f) => {
                const on = settings.font === f;
                return (
                  <Pressable key={f} onPress={() => changeSettings({ font: f })}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: on ? th.btn : th.chip }}>
                    <Text style={{ fontSize: 13, color: on ? th.btnText : th.head, fontFamily: bodyFont(f, 'Regular') }}>{f}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[lbl, { color: th.label }]}>WEIGHT</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {WEIGHTS.map((w) => {
                const on = settings.weight === w;
                return (
                  <Pressable key={w} onPress={() => changeSettings({ weight: w })}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: on ? th.btn : th.chip }}>
                    <Text style={{ fontSize: 13, color: on ? th.btnText : th.head, fontFamily: F.med }}>{w}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Row label="TEXT SIZE" th={th} left="A" right="A" rightBig>
              <Slider value={(size - 14) / 14} track={th.track} fill={th.fill} onChange={(v) => changeSettings({ fontSize: Math.round(14 + v * 14) })} />
            </Row>
            <Row label="LINE HEIGHT" th={th} left="≡" right="☰">
              <Slider value={(settings.lineHeight - 1.3) / 1} track={th.track} fill={th.fill} onChange={(v) => changeSettings({ lineHeight: Math.round((1.3 + v) * 20) / 20 })} />
            </Row>
            <Row label="PARAGRAPH SPACING" th={th} left="▫" right="▭">
              <Slider value={(settings.paraSpacing - 6) / 30} track={th.track} fill={th.fill} onChange={(v) => changeSettings({ paraSpacing: Math.round(6 + v * 30) })} />
            </Row>
            <Row label="TEXT OPACITY" th={th} left="◌" right="●">
              <Slider value={(settings.opacity - 0.5) / 0.5} track={th.track} fill={th.fill} onChange={(v) => changeSettings({ opacity: Math.round((0.5 + v * 0.5) * 20) / 20 })} />
            </Row>

            <View style={{ borderRadius: 14, backgroundColor: th.chip, padding: 14, marginTop: 20 }}>
              <Text style={{ color: th.text, opacity: settings.opacity, fontFamily: font, fontSize: size, lineHeight: size * settings.lineHeight }}>
                The quick brown fox jumps over the lazy dog.
              </Text>
            </View>
            <Pressable onPress={() => changeSettings({ ...defaultSettings })} style={{ alignSelf: 'center', marginTop: 16 }}>
              <Text style={{ color: th.muted, fontFamily: F.med, fontSize: 13 }}>Reset to defaults</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Search in this book */}
      <Modal visible={find} animationType="slide" onRequestClose={() => setFind(false)}>
        <View style={{ flex: 1, backgroundColor: th.bg, paddingTop: insets.top + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
            <Pressable onPress={() => setFind(false)} hitSlop={12}><BackIcon color={th.head} /></Pressable>
            <TextInput
              autoFocus value={query} onChangeText={setQuery} placeholder="Search in this book" placeholderTextColor={th.muted}
              style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: th.chip, color: th.head, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15 }}
            />
          </View>
          <Text style={{ color: th.muted, fontFamily: F.reg, fontSize: 12, paddingHorizontal: 20, marginBottom: 6 }}>
            {query.trim().length < 2 ? 'Type at least two letters' : hits.length ? `${hits.length}${hits.length >= 80 ? '+' : ''} results` : 'No results'}
          </Text>
          <FlatList
            data={hits}
            keyExtractor={(h) => `${h.ch}-${h.para}`}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => { setFind(false); goTo(item.ch, chapters[item.ch].paras.length ? item.para / chapters[item.ch].paras.length : 0); }}
                style={{ paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: th.border }}>
                <Text style={{ color: th.label, fontFamily: F.med, fontSize: 12 }}>Chapter {item.ch + 1} · {chapters[item.ch].title}</Text>
                <Text style={{ color: th.text, fontFamily: F.reg, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{item.snippet}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>

      {/* Chapter list */}
      <Modal visible={toc} animationType="slide" onRequestClose={() => setToc(false)}>
        <View style={{ flex: 1, backgroundColor: th.bg, paddingTop: insets.top + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
            <Pressable onPress={() => setToc(false)} hitSlop={12}><BackIcon color={th.head} /></Pressable>
            <View>
              <Text style={{ color: th.head, fontSize: 20, fontFamily: F.semi }}>Chapters</Text>
              <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg }}>{book.title} · {chapters.length} chapters</Text>
            </View>
          </View>
          <FlatList
            data={chapters}
            keyExtractor={(_, i) => String(i)}
            initialScrollIndex={Math.max(0, idx - 2)}
            getItemLayout={(_, i) => ({ length: 58, offset: 58 * i, index: i })}
            renderItem={({ item, index }) => {
              const cur = index === idx;
              return (
                <Pressable onPress={() => { setToc(false); goTo(index); }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 14, height: 58, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: th.border, backgroundColor: cur ? th.sheet : 'transparent' }}>
                  <Text style={{ width: 28, fontSize: 14, color: cur ? th.accent : th.muted, fontFamily: cur ? F.semi : F.reg }}>{index + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ color: th.head, fontSize: 15, fontFamily: cur ? F.semi : F.reg }}>{item.title}</Text>
                    <Text style={{ color: cur ? th.accent : th.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>
                      {cur ? `Reading · ${percent}%` : index < idx ? 'Read' : 'Unread'}
                      {marks.some((m) => m.chapter === index) ? ' · Bookmarked' : ''}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

function Row({ label, th, left, right, rightBig, children }: {
  label: string; th: { label: string; head: string }; left: string; right: string; rightBig?: boolean; children: React.ReactNode;
}) {
  return (
    <>
      <Text style={[lbl, { color: th.label }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Text style={{ color: th.head, fontSize: 13 }}>{left}</Text>
        {children}
        <Text style={{ color: th.head, fontSize: rightBig ? 22 : 16 }}>{right}</Text>
      </View>
    </>
  );
}

const lbl = { fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginTop: 20, marginBottom: 10 } as const;
