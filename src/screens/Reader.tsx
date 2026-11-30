import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList, Modal, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StatusBar, Text, View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '../components/Slider';
import { BackIcon, BookmarkIcon } from '../components/Icons';
import {
  Book, Chapter, ReaderSettings, addReadingMinutes, defaultSettings, loadBooks, loadChapters,
  loadSettings, saveSettings, updateBook,
} from '../lib/store';
import { F, readerThemes } from '../theme';

export type RootParams = { Tabs: undefined; Reader: { id: string } };
type Props = NativeStackScreenProps<RootParams, 'Reader'>;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const bodyFont = (f: ReaderSettings['font']) =>
  f === 'Literata' ? 'Literata_400Regular' : f === 'Rubik' ? 'Rubik_400Regular' : Platform.select({ android: 'serif', default: 'Georgia' });

export default function Reader({ route, navigation }: Props) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [idx, setIdx] = useState(0);
  const [frac, setFrac] = useState(0);
  const [settings, setSettings] = useState<ReaderSettings>(defaultSettings);
  const [panel, setPanel] = useState(false);
  const [toc, setToc] = useState(false);
  const [marks, setMarks] = useState<Book['bookmarks']>([]);

  const scrollRef = useRef<ScrollView>(null);
  const pending = useRef<number | null>(null);
  const dims = useRef({ content: 0, layout: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ idx: 0, frac: 0, total: 1, loaded: false });
  const started = useRef(Date.now());

  const th = readerThemes[settings.theme];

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
      const [books, s] = await Promise.all([loadBooks(), loadSettings()]);
      const b = books.find((x) => x.id === id);
      if (!b) { navigation.goBack(); return; }
      const ch = await loadChapters(id);
      setSettings(s);
      setBook(b); setChapters(ch); setMarks(b.bookmarks ?? []);
      setIdx(b.chapter); setFrac(b.scroll);
      pending.current = b.scroll;
      latest.current = { idx: b.chapter, frac: b.scroll, total: ch.length, loaded: true };
    })();
  }, [id, navigation]);

  // Save progress and reading time when leaving the reader.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    const mins = (Date.now() - started.current) / 60000;
    if (mins > 0.2) addReadingMinutes(mins);
  }, []);
  useEffect(() => () => { save(); }, [save]);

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

  const goTo = (n: number) => {
    if (n < 0 || n >= chapters.length) return;
    pending.current = 0;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    latest.current.idx = n; latest.current.frac = 0;
    setIdx(n); setFrac(0);
    schedule();
  };

  const changeSettings = (patch: Partial<ReaderSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const hasMark = marks.some((m) => m.chapter === idx);
  const toggleMark = () => {
    const next = hasMark ? marks.filter((m) => m.chapter !== idx) : [...marks, { chapter: idx, scroll: frac }];
    setMarks(next);
    updateBook(id, { bookmarks: next });
  };

  if (!book || !chapters.length) {
    return <View style={{ flex: 1, backgroundColor: th.bg }} />;
  }

  const ch = chapters[idx];
  const percent = Math.round(((idx + frac) / chapters.length) * 100);
  const size = settings.fontSize;
  const sizeValue = (size - 14) / 12;

  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <StatusBar barStyle={settings.theme === 'night' ? 'light-content' : 'dark-content'} backgroundColor={th.bg} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: insets.top + 12 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={th.head} /></Pressable>
        <Pressable onPress={() => setToc(true)} style={{ flex: 1, marginHorizontal: 12 }}>
          <Text numberOfLines={1} style={{ color: th.head, fontSize: 14, fontFamily: F.med, textAlign: 'center' }}>{book.title}</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Pressable onPress={toggleMark} hitSlop={10}><BookmarkIcon color={th.head} filled={hasMark} /></Pressable>
          <Pressable onPress={() => setPanel(true)} hitSlop={10}>
            <Text style={{ color: th.accent, fontSize: 16, fontFamily: F.med }}>Aa</Text>
          </Pressable>
        </View>
      </View>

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
        contentContainerStyle={{ paddingHorizontal: 28, paddingTop: 28, paddingBottom: 150 }}
      >
        <Text style={{ color: th.label, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', fontFamily: F.reg }}>
          Chapter {idx + 1}
        </Text>
        <Text style={{ color: th.head, fontSize: 26, lineHeight: 31, fontFamily: F.serifMed, marginTop: 8, marginBottom: 22 }}>
          {ch.title}
        </Text>
        {ch.paras.map((p, i) => (
          <Text key={i} selectable style={{ color: th.text, fontSize: size, lineHeight: size * 1.75, fontFamily: bodyFont(settings.font), marginBottom: 18 }}>
            {p}
          </Text>
        ))}
      </ScrollView>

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

      {/* Text settings sheet */}
      <Modal visible={panel} transparent animationType="slide" onRequestClose={() => setPanel(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setPanel(false)} />
        <View style={{ backgroundColor: th.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 24, paddingTop: 12, paddingBottom: insets.bottom + 24 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: th.ring, alignSelf: 'center' }} />
          <Text style={[lbl, { color: th.label, marginTop: 20 }]}>TEXT SIZE</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Text style={{ color: th.head, fontSize: 13 }}>A</Text>
            <Slider value={sizeValue} track={th.track} fill={th.fill}
              onChange={(v) => changeSettings({ fontSize: Math.round(14 + v * 12) })} />
            <Text style={{ color: th.head, fontSize: 22 }}>A</Text>
          </View>
          <Text style={[lbl, { color: th.label }]}>FONT</Text>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            {(['Literata', 'Rubik', 'Serif'] as const).map((f) => {
              const on = settings.font === f;
              return (
                <Pressable key={f} onPress={() => changeSettings({ font: f })}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: on ? th.btn : th.chip }}>
                  <Text style={{ fontSize: 14, color: on ? th.btnText : th.head, fontFamily: bodyFont(f) }}>{f}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[lbl, { color: th.label }]}>THEME</Text>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            {([['night', 'Night', '#0A1830'], ['sepia', 'Sepia', '#F3E9D2'], ['paper', 'Paper', '#FFFFFF']] as const).map(([k, name, bg]) => (
              <Pressable key={k} onPress={() => changeSettings({ theme: k })} style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ height: 44, alignSelf: 'stretch', borderRadius: 12, backgroundColor: bg, borderWidth: 2, borderColor: settings.theme === k ? '#F4A857' : th.border, marginBottom: 6 }} />
                <Text style={{ color: th.muted, fontSize: 12, fontFamily: F.reg }}>{name}</Text>
              </Pressable>
            ))}
          </View>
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

const lbl = { fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginTop: 18, marginBottom: 10 } as const;
