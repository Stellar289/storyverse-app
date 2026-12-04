import React, { useEffect, useState } from 'react';
import { Alert, Image, FlatList, Modal, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  const [openC, setOpenC] = useState<FreeComic | null>(null);
  const { width } = useWindowDimensions();
  const posterW = Math.floor((width - 40 - 24) / 3);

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

  const all = searchComics('', 'All');
  const hero = all.find((c) => c.cover) ?? all[0];
  const mine = all.filter((c) => have[c.id]);
  const rows = COMIC_SHELVES.filter((n) => n !== 'All').map((n) => [n, searchComics('', n).slice(0, 14)] as [string, FreeComic[]]).filter(([, l]) => l.length);

  const Poster = ({ c, w, onPress }: { c: FreeComic; w: number; onPress: () => void }) => (
    <Pressable onPress={onPress} style={{ width: w }}>
      <View style={{ elevation: 4, shadowColor: '#10162F', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, borderRadius: 14 }}>
        <Cover title={c.title} author={c.creator} color={colorFor(c.id.length * 53 + c.id.charCodeAt(0))} url={c.cover} w={w} h={Math.round(w * 1.45)} radius={14} />
        {have[c.id] ? <View style={{ position: 'absolute', left: 6, top: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(8,10,24,0.7)' }}><Text style={{ color: '#fff', fontSize: 10, fontFamily: F.med }}>Saved</Text></View> : null}
      </View>
      <Text numberOfLines={2} style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 6 }}>{c.title}</Text>
    </Pressable>
  );
  const Row = ({ title, items, onAll }: { title: string; items: FreeComic[]; onAll?: () => void }) => (
    <View style={{ marginTop: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 20 }}>
        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{title}</Text>
        {onAll ? <Pressable onPress={onAll}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>See all</Text></Pressable> : null}
      </View>
      <FlatList horizontal data={items} keyExtractor={(c) => title + c.id} showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}
        renderItem={({ item }) => <Poster c={item} w={118} onPress={() => setOpenC(item)} />} />
    </View>
  );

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

      {text || shelf !== 'All' ? (
        <FlatList
          data={shown}
          numColumns={3}
          keyExtractor={(c) => c.id}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140, paddingTop: 10, gap: 14 }}
          ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 50, fontFamily: F.reg }}>No comics match that.</Text>}
          renderItem={({ item }) => <Poster c={item} w={posterW} onPress={() => setOpenC(item)} />}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          {hero && (
            <Pressable onPress={() => setOpenC(hero)} style={{ marginHorizontal: 20, marginTop: 6, height: 330, borderRadius: 26, overflow: 'hidden', backgroundColor: t.card2, elevation: 5, shadowColor: '#10162F', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}>
              <Image source={{ uri: hero.cover }} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: undefined, height: undefined }} />
              <LinearGradient colors={['transparent', 'rgba(8,10,24,0.92)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190 }} />
              <View style={{ position: 'absolute', left: 18, right: 18, bottom: 18 }}>
                <Text style={{ color: '#9FD0FF', fontSize: 11, letterSpacing: 1.2, fontFamily: F.semi }}>FEATURED</Text>
                <Text numberOfLines={2} style={{ color: '#fff', fontSize: 24, fontFamily: F.semi, marginTop: 4 }}>{hero.title}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>{hero.cat}{hero.year ? ` · ${hero.year}` : ''}</Text>
                <View style={{ alignSelf: 'flex-start', marginTop: 12, borderRadius: 18, overflow: 'hidden' }}>
                  <Grad diagonal={false} style={{ paddingVertical: 10, paddingHorizontal: 22 }}><Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 14 }}>{have[hero.id] ? 'Read now' : 'Get this comic'}</Text></Grad>
                </View>
              </View>
            </Pressable>
          )}
          {mine.length > 0 && <Row title="My comics" items={mine} />}
          {rows.map(([name, items]) => <Row key={name} title={name} items={items} onAll={() => setShelf(name)} />)}
          <Text style={{ color: t.muted, fontSize: 11, textAlign: 'center', marginTop: 24, marginHorizontal: 30, lineHeight: 16, fontFamily: F.reg }}>Vintage comics shared as public domain on the Internet Archive. If you think something here should not be shared, please tell us.</Text>
        </ScrollView>
      )}

      <Modal visible={!!openC} transparent animationType="slide" onRequestClose={() => setOpenC(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }} onPress={() => !busy && setOpenC(null)}>
          {openC && (
            <Pressable style={{ backgroundColor: t.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: insets.bottom + 20 }}>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <Cover title={openC.title} author={openC.creator} color={colorFor(openC.id.length * 53 + openC.id.charCodeAt(0))} url={openC.cover} w={110} h={160} radius={14} />
                <View style={{ flex: 1, justifyContent: 'flex-end' }}>
                  <Text numberOfLines={3} style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>{openC.title}</Text>
                  <Text numberOfLines={2} style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4 }}>{openC.creator || 'Unknown creator'}</Text>
                  <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>{openC.cat}{openC.year ? ` · ${openC.year}` : ''} · {Math.round(openC.size / 1048576)} MB</Text>
                </View>
              </View>
              {busy === openC.id ? (
                <View style={{ marginTop: 20 }}>
                  <GlowBar progress={pct} height={10} />
                  <Text style={{ color: t.muted, fontSize: 12, marginTop: 8, fontFamily: F.reg }}>{pct > 0.98 ? 'Unpacking pages...' : `Downloading ${Math.round(pct * 100)}%`}</Text>
                </View>
              ) : (
                <Pressable onPress={async () => { const c = openC; await get(c); setOpenC(null); }} style={{ marginTop: 20, height: 54, borderRadius: 18, overflow: 'hidden' }}>
                  <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 15 }}>{have[openC.id] ? 'Read' : 'Download and read'}</Text></Grad>
                </Pressable>
              )}
              <Text style={{ color: t.muted, fontSize: 11, marginTop: 12, fontFamily: F.reg }}>Large files download best on Wi-Fi. Comics are saved on this phone for offline reading.</Text>
            </Pressable>
          )}
        </Pressable>
      </Modal>

      <SortFilterSheet visible={sheet} title="Sort comics" onClose={() => setSheet(false)} onReset={() => setSort('Most popular')}
        onChange={(_k, v) => setSort(v)} groups={[{ key: 'sort', title: 'Sort by', options: ['Most popular', 'Title', 'Smallest file', 'Newest'], value: sort }]} />
    </View>
  );
}
