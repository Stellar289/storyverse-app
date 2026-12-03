import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import { Grad, GlowBar } from '../components/Grad';
import { BackIcon, SearchIcon } from '../components/Icons';
import SortFilterSheet from '../components/SortFilterSheet';
import { COMIC_SHELVES, FreeComic, downloadComic, searchComics } from '../lib/freecomics';
import { loadBooks } from '../lib/store';
import { colorFor } from '../lib/gutenberg';
import { F, useTheme } from '../theme';

// Free comics: browse, download and read. Everything here is openly shared on the Internet Archive.
export default function Comics() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [shelf, setShelf] = useState('Popular');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<FreeComic[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [have, setHave] = useState<Record<string, string>>({});
  const [sort, setSort] = useState('Most downloaded');
  const [sheet, setSheet] = useState(false);
  const run = useRef(0);

  const effective = query || COMIC_SHELVES.find((s) => s.name === shelf)?.q || '';

  const load = useCallback(async (p: number, reset: boolean) => {
    const my = ++run.current;
    setLoading(true); setErr('');
    try {
      const r = await searchComics(effective, p);
      if (my !== run.current) return;
      setItems((l) => (reset ? r : [...l, ...r.filter((x) => !l.some((y) => y.id === x.id))]));
      setMore(r.length >= 24); setPage(p);
    } catch (e: any) {
      if (my === run.current) setErr(e?.message ?? 'Could not reach the comics library. Check your connection.');
    }
    if (my === run.current) setLoading(false);
  }, [effective]);

  useEffect(() => { setItems([]); load(1, true); }, [load]);
  useEffect(() => {
    const refresh = () => loadBooks().then((l) => {
      const m: Record<string, string> = {};
      l.forEach((b) => { if (b.sourceId?.startsWith('ia-')) m[b.sourceId.slice(3)] = b.id; });
      setHave(m);
    });
    refresh();
    return nav.addListener('focus', refresh);
  }, [nav]);

  const get = async (c: FreeComic) => {
    if (have[c.id]) { nav.navigate('Reader', { id: have[c.id] }); return; }
    setBusy(c.id); setPct(0);
    try {
      const b = await downloadComic(c, setPct);
      setHave((h) => ({ ...h, [c.id]: b.id }));
      nav.navigate('Reader', { id: b.id });
    } catch (e: any) {
      Alert.alert('Could not get this comic', e?.message ?? 'Something went wrong.');
    }
    setBusy(null);
  };

  const shown = [...items];
  if (sort === 'Title') shown.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === 'Newest') shown.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  else if (sort === 'Oldest') shown.sort((a, b) => Number(a.year || 9999) - Number(b.year || 9999));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi, flex: 1 }}>Free Comics</Text>
        <Pressable onPress={() => setSheet(true)} style={{ paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: t.card, justifyContent: 'center' }}>
          <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>Sort</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginTop: 14, height: 46, borderRadius: 23, backgroundColor: t.card, paddingHorizontal: 16 }}>
        <SearchIcon color={t.muted} size={19} />
        <TextInput value={text} onChangeText={setText} returnKeyType="search" onSubmitEditing={() => setQuery(text.trim())}
          placeholder="Search comics and creators" placeholderTextColor={t.muted} style={{ flex: 1, color: t.text, fontFamily: F.reg, fontSize: 14, padding: 0 }} />
        {query ? <Pressable onPress={() => { setText(''); setQuery(''); }}><Text style={{ color: t.link, fontFamily: F.med, fontSize: 13 }}>Clear</Text></Pressable> : null}
      </View>

      <View style={{ height: 52 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, alignItems: 'center' }}>
          {COMIC_SHELVES.map((s) => {
            const on = !query && s.name === shelf;
            return (
              <Pressable key={s.name} onPress={() => { setQuery(''); setText(''); setShelf(s.name); }} style={{ borderRadius: 18, overflow: 'hidden', marginTop: 10 }}>
                {on ? (
                  <Grad diagonal={false} style={{ paddingVertical: 8, paddingHorizontal: 16 }}><Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 13 }}>{s.name}</Text></Grad>
                ) : (
                  <View style={{ paddingVertical: 8, paddingHorizontal: 16, backgroundColor: t.card2 }}><Text style={{ color: t.text, fontFamily: F.reg, fontSize: 13 }}>{s.name}</Text></View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {err ? (
        <View style={{ margin: 20, padding: 18, borderRadius: 18, backgroundColor: t.card }}>
          <Text style={{ color: t.text, fontFamily: F.med, fontSize: 14 }}>{err}</Text>
          <Pressable onPress={() => load(1, true)} style={{ marginTop: 12 }}><Text style={{ color: t.link, fontFamily: F.semi }}>Try again</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, paddingTop: 6 }}
          onEndReachedThreshold={0.6}
          onEndReached={() => { if (!loading && more && items.length) load(page + 1, false); }}
          ListEmptyComponent={loading ? <ActivityIndicator color={t.accent} style={{ marginTop: 50 }} /> : <Text style={{ color: t.muted, textAlign: 'center', marginTop: 50, fontFamily: F.reg }}>No comics found.</Text>}
          ListFooterComponent={loading && items.length ? <ActivityIndicator color={t.accent} style={{ marginVertical: 20 }} /> : <Text style={{ color: t.muted, fontSize: 11, textAlign: 'center', marginTop: 16, fontFamily: F.reg }}>Public domain and openly shared comics from the Internet Archive</Text>}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 10 }}>
              <Cover title={item.title} author={item.creator} color={colorFor(item.id.length * 53 + item.id.charCodeAt(0))} url={item.cover} w={78} h={110} radius={12} />
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Text numberOfLines={2} style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>{item.title}</Text>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>{item.creator || 'Unknown creator'}{item.year ? ` · ${item.year}` : ''}</Text>
                {busy === item.id ? (
                  <View style={{ marginTop: 12 }}>
                    <GlowBar progress={pct} height={8} />
                    <Text style={{ color: t.muted, fontSize: 11, marginTop: 6, fontFamily: F.reg }}>{pct > 0.98 ? 'Unpacking pages…' : `Downloading ${Math.round(pct * 100)}%`}</Text>
                  </View>
                ) : (
                  <Pressable onPress={() => get(item)} disabled={!!busy} style={{ alignSelf: 'flex-start', marginTop: 12, borderRadius: 18, overflow: 'hidden', opacity: busy ? 0.4 : 1 }}>
                    <Grad diagonal={false} style={{ paddingVertical: 8, paddingHorizontal: 18 }}>
                      <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 13 }}>{have[item.id] ? 'Read' : 'Download and read'}</Text>
                    </Grad>
                  </Pressable>
                )}
              </View>
            </View>
          )}
        />
      )}

      <SortFilterSheet visible={sheet} title="Sort comics" onClose={() => setSheet(false)} onReset={() => setSort('Most downloaded')}
        onChange={(_k, v) => setSort(v)} groups={[{ key: 'sort', title: 'Sort by', options: ['Most downloaded', 'Title', 'Newest', 'Oldest'], value: sort }]} />
    </View>
  );
}
