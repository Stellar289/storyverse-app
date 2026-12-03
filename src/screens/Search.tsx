import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BookRow from '../components/BookRow';
import { ErrorBox, Loading } from '../components/StateView';
import { BackIcon, FilterIcon, SearchIcon } from '../components/Icons';
import SortFilterSheet from '../components/SortFilterSheet';
import { loadBooks } from '../lib/store';
import { GBook, fetchBooks, fetchUrl } from '../lib/gutenberg';
import { RootParams } from '../navTypes';
import { IMAGE_GENRES } from '../lib/genres';
import ArchiveSection from '../components/ArchiveSection';
import GenreCard from '../components/GenreCard';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Search'>;
const RECENT_KEY = 'sv.recentSearches';

export default function Search({ route, navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const topic = route.params?.topic;
  const title = route.params?.title;
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [items, setItems] = useState<GBook[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [sort, setSort] = useState('Relevance');
  const [hide, setHide] = useState('Show all');
  const [sheet, setSheet] = useState(false);
  const [have, setHave] = useState<Set<string>>(new Set());
  useEffect(() => { loadBooks().then((l) => setHave(new Set(l.map((b) => b.sourceId || '')))); }, []);
  const view = React.useMemo(() => {
    let l = items;
    if (hide === 'Hide mine') l = l.filter((b) => !have.has(`pg${b.id}`));
    const c = [...l];
    if (sort === 'Most popular') c.sort((a, b) => b.download_count - a.download_count);
    else if (sort === 'Title') c.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'Author') c.sort((a, b) => (a.authors[0]?.name || '').localeCompare(b.authors[0]?.name || ''));
    return c;
  }, [items, sort, hide, have]);
  const token = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY).then((r) => r && setRecent(JSON.parse(r))).catch(() => {});
  }, []);

  const run = useCallback(async (q: string) => {
    const my = ++token.current;
    setLoading(true); setError(''); setSearched(true);
    try {
      const p = await fetchBooks({ search: q || undefined, topic });
      if (my !== token.current) return;
      setItems(p.results); setNext(p.next);
    } catch (e: any) {
      if (my === token.current) setError(e.message ?? 'Something went wrong.');
    } finally {
      if (my === token.current) setLoading(false);
    }
  }, [topic]);

  useEffect(() => { if (topic) run(''); }, [topic, run]);
  const startQuery = route.params?.query;
  useEffect(() => { if (startQuery) submit(startQuery); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startQuery]);

  const submit = (q: string) => {
    const s = q.trim();
    if (!s) return;
    setText(s); setQuery(s);
    const nextRecent = [s, ...recent.filter((r) => r !== s)].slice(0, 6);
    setRecent(nextRecent);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent)).catch(() => {});
    run(s);
  };

  const loadMore = async () => {
    if (!next || loading) return;
    try {
      const p = await fetchUrl(next);
      setItems((l) => [...l, ...p.results]); setNext(p.next);
    } catch { /* ignore */ }
  };

  const showResults = searched;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 }}>
        {topic ? (
          <>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
            <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>{title ?? 'Browse'}</Text>
          </>
        ) : (
          <>
            <View style={{ flex: 1, height: 48, borderRadius: 16, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.link, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
              <SearchIcon color={t.muted} size={20} />
              <TextInput
                value={text} onChangeText={setText} autoFocus returnKeyType="search"
                onSubmitEditing={() => submit(text)}
                placeholder="Search books and authors" placeholderTextColor={t.muted}
                style={{ flex: 1, color: t.text, fontSize: 14, fontFamily: F.reg, padding: 0 }}
              />
            </View>
            <Pressable onPress={() => navigation.goBack()}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.reg }}>Cancel</Text></Pressable>
          </>
        )}
      </View>

      {!showResults ? (
        <View style={{ paddingTop: 8 }}>
          {recent.length > 0 && (
            <>
              <Text style={heading(t.text)}>Recent</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }}>
                {recent.map((r) => (
                  <Pressable key={r} onPress={() => submit(r)} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.card2 }}>
                    <Text style={{ color: t.text, fontSize: 13, fontFamily: F.reg }}>{r}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <Text style={heading(t.text)}>Browse genres</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, paddingHorizontal: 20 }}>
            {IMAGE_GENRES.map((g) => (
              <GenreCard key={g.name} genre={g} half onPress={() => navigation.push('Search', { topic: g.topic, title: g.name })} />
            ))}
          </View>
        </View>
      ) : error ? (
        <ErrorBox message={error} onRetry={() => run(query)} />
      ) : (
        <FlatList
          style={{ marginTop: 12 }}
          data={view}
          ListHeaderComponent={items.length > 0 ? (
            <Pressable onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginBottom: 6 }}>
              <FilterIcon color={t.link} size={18} />
              <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.med }}>Sort: <Text style={{ color: t.link }}>{sort}</Text>{hide !== 'Show all' ? <Text style={{ color: t.link }}> · {hide}</Text> : null}</Text>
            </Pressable>
          ) : null}
          keyExtractor={(b) => String(b.id)}
          renderItem={({ item }) => <BookRow book={item} onPress={() => navigation.navigate('Details', { book: item })} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={loading ? <Loading note="Searching the library. The first search can take up to a minute." /> : (
            <Text style={{ color: t.muted, textAlign: 'center', marginTop: 40, fontFamily: F.reg }}>No books found.</Text>
          )}
          ListFooterComponent={loading && items.length > 0 ? <Loading /> : (loading || topic ? <View style={{ height: 24 }} /> : <ArchiveSection query={query} />)}
        />
      )}
      <SortFilterSheet
        visible={sheet} onClose={() => setSheet(false)}
        onReset={() => { setSort('Relevance'); setHide('Show all'); }}
        onChange={(k, v) => (k === 'sort' ? setSort(v) : setHide(v))}
        groups={[
          { key: 'sort', title: 'Sort by', options: ['Relevance', 'Most popular', 'Title', 'Author'], value: sort },
          { key: 'hide', title: 'Filter', options: ['Show all', 'Hide mine'], value: hide },
        ]}
      />
    </View>
  );
}

const heading = (color: string) => ({ color, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24, marginBottom: 12 } as const);
