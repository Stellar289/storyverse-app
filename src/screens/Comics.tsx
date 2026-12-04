import React, { useEffect, useState } from 'react';
import { Alert, Image, FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import { Grad, GlowBar } from '../components/Grad';
import { BackIcon, SearchIcon } from '../components/Icons';
import SortFilterSheet from '../components/SortFilterSheet';
import { COMIC_SHELVES, FreeComic, downloadComic, searchComics } from '../lib/freecomics';
import { loadBooks } from '../lib/store';
import { colorFor } from '../lib/gutenberg';
import { ART } from '../lib/art.generated';
import { F, useTheme } from '../theme';

// Free comics: browse, download and read. Everything here is openly shared on the Internet Archive.
export default function Comics() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [shelf, setShelf] = useState('All');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [pct, setPct] = useState(0);
  const [have, setHave] = useState<Record<string, string>>({});
  const [sort, setSort] = useState('Most popular');
  const [sheet, setSheet] = useState(false);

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
    if (busy) return;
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

  const shown = searchComics(text, shelf);
  if (sort === 'Title') shown.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === 'Smallest file') shown.sort((a, b) => a.size - b.size);
  else if (sort === 'Newest') shown.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));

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
        <TextInput value={text} onChangeText={setText} returnKeyType="search" 
          placeholder="Search comics and creators" placeholderTextColor={t.muted} style={{ flex: 1, color: t.text, fontFamily: F.reg, fontSize: 14, padding: 0 }} />
        {text ? <Pressable onPress={() => setText('')}><Text style={{ color: t.link, fontFamily: F.med, fontSize: 13 }}>Clear</Text></Pressable> : null}
      </View>

      <View style={{ height: 52 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, alignItems: 'center' }}>
          {COMIC_SHELVES.map((name) => {
            const s = { name };
            const on = name === shelf;
            return (
              <Pressable key={s.name} onPress={() => setShelf(s.name)} style={{ borderRadius: 18, overflow: 'hidden', marginTop: 10 }}>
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

      {(
        <FlatList
          data={shown}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, paddingTop: 6 }}
          ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 50, fontFamily: F.reg }}>No comics match that.</Text>}
          ListFooterComponent={<Text style={{ color: t.muted, fontSize: 11, textAlign: 'center', marginTop: 16, lineHeight: 16, fontFamily: F.reg }}>Vintage comics shared as public domain on the Internet Archive. If you think something here should not be shared, please tell us.</Text>}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 10 }}>
              <Cover title={item.title} author={item.creator} color={colorFor(item.id.length * 53 + item.id.charCodeAt(0))} url={item.cover} w={78} h={110} radius={12} />
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Text numberOfLines={2} style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>{item.title}</Text>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>{item.cat}{item.year ? ` · ${item.year}` : ''} · {Math.round(item.size / 1048576)} MB</Text>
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

      <SortFilterSheet visible={sheet} title="Sort comics" onClose={() => setSheet(false)} onReset={() => setSort('Most popular')}
        onChange={(_k, v) => setSort(v)} groups={[{ key: 'sort', title: 'Sort by', options: ['Most popular', 'Title', 'Smallest file', 'Newest'], value: sort }]} />
    </View>
  );
}
