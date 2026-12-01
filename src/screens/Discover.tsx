import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import BookRow from '../components/BookRow';
import Cover from '../components/Cover';
import { ErrorBox, Loading } from '../components/StateView';
import { SearchIcon } from '../components/Icons';
import { GBook, Page, authorName, colorFor, compact, coverUrl, fetchBooks, fetchUrl, shortTitle } from '../lib/gutenberg';
import { GENRES, IMAGE_GENRES, PLAIN_GENRES } from '../lib/genres';
import GenreCard from '../components/GenreCard';
import { loadApp } from '../lib/settings';
import { Book, loadBooks } from '../lib/store';
import { F, useTheme } from '../theme';

const TABS = ['Discover', 'For You', 'Trending', 'Genres', 'My Library'] as const;
type Tab = (typeof TABS)[number];

export default function Discover() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('Discover');
  const [popular, setPopular] = useState<GBook[]>([]);
  const [more, setMore] = useState<GBook[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [local, setLocal] = useState<Book[]>([]);

  // Trending tab: endless list
  const [list, setList] = useState<GBook[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // For You tab: books from the genres picked in onboarding or settings
  const [mine, setMine] = useState<GBook[]>([]);
  const [mineState, setMineState] = useState<'idle' | 'loading' | 'none' | 'error'>('idle');
  const loadMine = useCallback(async () => {
    setMineState('loading');
    try {
      const names = (await loadApp()).genres.slice(0, 4);
      const topics = GENRES.filter((g) => names.includes(g.name));
      if (!topics.length) { setMine([]); setMineState('none'); return; }
      const pages = await Promise.all(topics.map((g) => fetchBooks({ topic: g.topic })));
      const seen = new Set<number>();
      const mixed: GBook[] = [];
      for (let i = 0; i < 10; i++) {
        for (const pg of pages) {
          const b = pg.results[i];
          if (b && !seen.has(b.id)) { seen.add(b.id); mixed.push(b); }
        }
      }
      setMine(mixed); setMineState('idle');
    } catch {
      setMineState('error');
    }
  }, []);
  useEffect(() => { if (tab === 'For You') loadMine(); }, [tab, loadMine]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const p1 = await fetchBooks({});
      setPopular(p1.results.slice(0, 10));
      setList(p1.results); setNext(p1.next);
      const p2 = p1.next ? await fetchUrl(p1.next) : ({ results: [] } as unknown as Page);
      setMore(p2.results.slice(0, 10));
    } catch (e: any) {
      setError(e.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { loadBooks().then(setLocal); }, []));

  const loadMore = async () => {
    if (!next || busy) return;
    setBusy(true);
    try {
      const p = await fetchUrl(next);
      setList((l) => [...l, ...p.results]); setNext(p.next);
    } catch { /* keep what we have */ } finally { setBusy(false); }
  };

  const open = (book: GBook) => nav.navigate('Details', { book });
  const byId = (id: string) => [...popular, ...more, ...list].find((b) => String(b.id) === id);

  const featured: CarouselItem[] = popular.map((b) => ({
    id: String(b.id), title: shortTitle(b.title), meta: authorName(b), tag: 'Novel',
    rating: `${compact(b.download_count)} reads`, color: colorFor(b.id), image: coverUrl(b),
  }));

  const recent = local.filter((b) => b.lastReadAt).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const continueItems: CarouselItem[] = recent.map((b) => ({
    id: b.id, title: b.title, color: b.color, image: b.coverUrl,
    progress: b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0,
  }));

  const header = (
    <View style={{ paddingTop: insets.top + 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
        <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Story <Text style={{ color: t.link }}>Verse</Text></Text>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Pressable onPress={() => nav.navigate('Search')} hitSlop={10}><SearchIcon color={t.text} /></Pressable>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.card2, borderWidth: 2, borderColor: t.link }} />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingHorizontal: 20, paddingTop: 18 }}>
        {TABS.map((k) => {
          const on = k === tab;
          return (
            <Pressable key={k} onPress={() => (k === 'My Library' ? nav.navigate('Library') : setTab(k))}>
              <Text style={{ fontSize: 14, fontFamily: on ? F.med : F.reg, color: on ? t.text : t.muted, paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: on ? t.accent : 'transparent' }}>{k}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  if (tab === 'For You') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        {header}
        {mineState === 'loading' ? <Loading note="Loading books. This can take a little while on a slow connection." /> : mineState === 'error' ? (
          <ErrorBox message="Could not load your picks. Check your connection." onRetry={loadMine} />
        ) : mineState === 'none' ? (
          <View style={{ margin: 20, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>Pick a few favorite genres to see books chosen for you.</Text>
            <Pressable onPress={() => nav.navigate('Settings')} style={{ marginTop: 14, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 14, backgroundColor: t.accent }}>
              <Text style={{ color: t.accentText, fontFamily: F.semi }}>Choose genres</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList data={mine} keyExtractor={(b) => String(b.id)} ListHeaderComponent={<View style={{ height: 10 }} />}
            renderItem={({ item }) => <BookRow book={item} onPress={() => open(item)} />}
            ListFooterComponent={<View style={{ height: 24 }} />} />
        )}
      </View>
    );
  }

  if (tab === 'Trending') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        {header}
        {error ? <ErrorBox message={error} onRetry={load} /> : (
          <FlatList
            data={list}
            keyExtractor={(b) => String(b.id)}
            renderItem={({ item }) => <BookRow book={item} onPress={() => open(item)} />}
            onEndReached={loadMore}
            onEndReachedThreshold={0.6}
            ListHeaderComponent={<View style={{ height: 10 }} />}
            ListFooterComponent={busy || loading ? <Loading note="Loading books. This can take a little while on a slow connection." /> : <View style={{ height: 24 }} />}
          />
        )}
      </View>
    );
  }

  if (tab === 'Genres') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        {header}
        <ScrollView contentContainerStyle={{ paddingTop: 20, paddingBottom: 24 }}>
          <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginBottom: 12 }}>Browse genres</Text>
          <View style={{ gap: 12, paddingHorizontal: 20 }}>
            {IMAGE_GENRES.map((g) => (
              <GenreCard key={g.name} genre={g} onPress={() => nav.navigate('Search', { topic: g.topic, title: g.name })} />
            ))}
          </View>
          <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 22, marginBottom: 12 }}>More genres</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, paddingHorizontal: 20 }}>
            {PLAIN_GENRES.map((g) => (
              <GenreCard key={g.name} genre={g} half onPress={() => nav.navigate('Search', { topic: g.topic, title: g.name })} />
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {loading && <Loading note="Loading books. This can take a little while on a slow connection." />}
        {error ? <ErrorBox message={error} onRetry={load} /> : null}
        {featured.length > 0 && (
          <FocusCarousel items={featured} onPress={(i) => { const b = byId(i.id); if (b) open(b); }} />
        )}
        {continueItems.length > 0 && (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20 }}>Continue Reading</Text>
            <FocusCarousel items={continueItems} itemWidth={124} itemHeight={176}
              onPress={(i) => nav.navigate('Reader', { id: i.id })} />
          </>
        )}
        {popular.length > 0 && (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 4 }}>Top authors</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 18 }}>
              {[...new Set([...popular, ...more].map((b) => authorName(b)))].filter((n) => n !== 'Unknown author').slice(0, 10).map((n, i) => (
                <Pressable key={n} onPress={() => nav.navigate('Search', { query: n })} style={{ alignItems: 'center', width: 72 }}>
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: ['#2E5AA8', '#8A2F4B', '#1F6F6B', '#6B3A82', '#B4452F', '#3A7D44'][i % 6], alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 20, fontFamily: F.semi }}>{n.split(' ').map((w) => w.charAt(0)).slice(0, 2).join('').toUpperCase()}</Text>
                  </View>
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 6 }}>{n}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}
        {more.length > 0 && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 20, marginTop: 4 }}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Trending Now</Text>
              <Pressable onPress={() => setTab('Trending')}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>See all</Text></Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 12 }}>
              {more.map((b) => (
                <Pressable key={b.id} onPress={() => open(b)}>
                  <Cover title={shortTitle(b.title)} author={authorName(b)} color={colorFor(b.id)} url={coverUrl(b)} w={108} h={160} radius={12} font={13} />
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>
    </View>
  );
}
