import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import Cover from '../components/Cover';
import CoverEditor from '../components/CoverEditor';
import { pickRaw } from '../lib/media';
import { BookmarkIcon, PlusIcon, SearchIcon } from '../components/Icons';
import {
  Book, CATEGORIES, Category, addBook, deleteBook, getReadingMinutes, loadBooks, loadCollections, saveCollections, updateBook,
} from '../lib/store';
import { makeBook, parseFile } from '../lib/importer';
import { importComic, isComicFile } from '../lib/comics';
import HeaderAvatar from '../components/HeaderAvatar';
import { FilterIcon } from '../components/Icons';
import SortFilterSheet from '../components/SortFilterSheet';
import { F, useTheme } from '../theme';

const BASE = ['All', 'Favorites', 'Saved for later', 'Novels', 'Short stories', 'Poetry', 'Comics', 'Novellas', 'Documents'] as const;
const CAT_OF: Record<string, Category> = { Novels: 'Novel', 'Short stories': 'Short story', Poetry: 'Poetry', Comics: 'Comic', Novellas: 'Novella', Documents: 'Document' };
const SORTS = ['Recent', 'Date added', 'Title A-Z', 'Title Z-A', 'Author', 'Progress', 'Longest', 'Shortest'] as const;
const STATUS = ['Any', 'Not started', 'Reading', 'Finished'] as const;
const SOURCE = ['Any', 'From catalogue', 'Imported'] as const;
type Sort = (typeof SORTS)[number];
type Status = (typeof STATUS)[number];
type Source = (typeof SOURCE)[number];
const WPM = 230;

const progressOf = (b: Book) => (b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0);

export default function Library() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [books, setBooks] = useState<Book[]>([]);
  const [colls, setColls] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(0);
  const [shelf, setShelf] = useState<string>('All');
  const [sort, setSort] = useState<Sort>('Recent');
  const [rstat, setRstat] = useState<Status>('Any');
  const [source, setSource] = useState<Source>('Any');
  const [sheet, setSheet] = useState(false);
  const [grid, setGrid] = useState(true);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<Book | null>(null);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [coverFor, setCoverFor] = useState<Book | null>(null);
  const [newColl, setNewColl] = useState('');
  const [collModal, setCollModal] = useState(false);

  const reload = useCallback(async () => {
    const [b, c, m] = await Promise.all([loadBooks(), loadCollections(), getReadingMinutes()]);
    setBooks(b); setColls(c); setMinutes(m);
    setMenu((cur) => (cur ? b.find((x) => x.id === cur.id) ?? null : null));
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const importBook = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
      if (res.canceled || !res.assets?.length) return;
      const file = res.assets[0];
      setBusy(true);
      if (isComicFile(file.name)) { await importComic(file.uri, file.name); await reload(); return; }
      const parsed = await parseFile(file.uri, file.name);
      await addBook(makeBook(parsed), parsed.chapters);
      await reload();
    } catch (e: any) {
      Alert.alert(e?.info ? 'Opened' : 'Could not import', e?.message ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const patch = async (b: Book, p: Partial<Book>) => { await updateBook(b.id, p); reload(); };
  const confirmDelete = (b: Book) =>
    Alert.alert('Remove book?', `"${b.title}" will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { setMenu(null); await deleteBook(b.id); reload(); } },
    ]);
  const open = (id: string) => nav.navigate('BookInfo', { id });

  const addCollection = async () => {
    const n = newColl.trim();
    if (!n || colls.includes(n)) { setCollModal(false); return; }
    const next = [...colls, n];
    await saveCollections(next);
    setColls(next); setNewColl(''); setCollModal(false); setShelf(n);
  };
  const removeCollection = (n: string) =>
    Alert.alert('Delete collection?', `"${n}" will be deleted. The books stay in your library.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const next = colls.filter((c) => c !== n);
          await saveCollections(next);
          for (const b of books.filter((x) => x.collections?.includes(n))) await updateBook(b.id, { collections: (b.collections ?? []).filter((c) => c !== n) });
          setShelf('All'); reload();
        },
      },
    ]);

  const recent = books.filter((b) => b.lastReadAt && !b.finished).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const carousel: CarouselItem[] = recent.map((b) => ({
    id: b.id, title: b.title,
    meta: `Ch. ${b.chapter + 1} · ${Math.max(1, Math.round((b.words * (1 - progressOf(b))) / WPM))} min left`,
    progress: progressOf(b), color: b.color, image: b.coverUrl,
  }));

  const shown = useMemo(() => {
    let l = books;
    if (shelf === 'Favorites') l = l.filter((b) => b.favorite);
    else if (shelf === 'Saved for later') l = l.filter((b) => b.later);
    else if (CAT_OF[shelf]) l = l.filter((b) => (b.category ?? 'Novel') === CAT_OF[shelf]);
    else if (colls.includes(shelf)) l = l.filter((b) => b.collections?.includes(shelf));
    const s = q.trim().toLowerCase();
    if (s) l = l.filter((b) => `${b.title} ${b.author}`.toLowerCase().includes(s));
    if (rstat === 'Finished') l = l.filter((b) => b.finished);
    else if (rstat === 'Reading') l = l.filter((b) => !b.finished && progressOf(b) > 0);
    else if (rstat === 'Not started') l = l.filter((b) => !b.finished && progressOf(b) === 0);
    if (source === 'From catalogue') l = l.filter((b) => !!b.sourceId);
    else if (source === 'Imported') l = l.filter((b) => !b.sourceId);
    const copy = [...l];
    if (sort === 'Title A-Z') copy.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'Title Z-A') copy.sort((a, b) => b.title.localeCompare(a.title));
    else if (sort === 'Date added') copy.sort((a, b) => b.addedAt - a.addedAt);
    else if (sort === 'Longest') copy.sort((a, b) => b.words - a.words);
    else if (sort === 'Shortest') copy.sort((a, b) => a.words - b.words);
    else if (sort === 'Author') copy.sort((a, b) => a.author.localeCompare(b.author));
    else if (sort === 'Progress') copy.sort((a, b) => progressOf(b) - progressOf(a));
    else copy.sort((a, b) => (b.lastReadAt ?? b.addedAt) - (a.lastReadAt ?? a.addedAt));
    return copy;
  }, [books, shelf, sort, q, colls, rstat, source]);

  const finished = books.filter((b) => b.finished).length;
  const hours = minutes >= 60 ? `${(minutes / 60).toFixed(1)}h` : `${Math.round(minutes)}m`;
  const shelves = [...BASE, ...colls];
  const count = (s: string) =>
    s === 'All' ? books.length : s === 'Favorites' ? books.filter((b) => b.favorite).length : s === 'Saved for later' ? books.filter((b) => b.later).length
      : CAT_OF[s] ? books.filter((b) => (b.category ?? 'Novel') === CAT_OF[s]).length : books.filter((b) => b.collections?.includes(s)).length;

  const status = (b: Book) => (b.finished ? 'Finished' : b.lastReadAt ? `${Math.round(progressOf(b) * 100)}%` : 'New');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 130 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <HeaderAvatar size={42} />
            <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi }}>Library</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => { setSearching((s) => !s); setQ(''); }} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
              <SearchIcon color={t.text} size={20} />
            </Pressable>
            <Pressable onPress={() => nav.navigate('Saved')} accessibilityLabel="Saved notes and words" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
              <BookmarkIcon color={t.text} size={20} />
            </Pressable>
            <Pressable onPress={importBook} disabled={busy} accessibilityLabel="Import a book" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              {busy ? <ActivityIndicator color={t.accentText} /> : <PlusIcon color={t.accentText} size={20} />}
            </Pressable>
          </View>
        </View>

        {searching && (
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search your library" placeholderTextColor={t.muted}
            style={{ marginHorizontal: 20, marginTop: 12, height: 44, borderRadius: 22, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg }} />
        )}

        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 16 }}>
          {[[String(books.length), 'Books'], [hours, 'Reading time'], [String(finished), 'Finished']].map(([v, l]) => (
            <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 22, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
              <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>{v}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{l}</Text>
            </View>
          ))}
        </View>

        {carousel.length > 0 && !q && (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 20 }}>Continue Reading</Text>
            <FocusCarousel items={carousel} itemWidth={124} itemHeight={176} onPress={(i) => open(i.id)} />
          </>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 8 }}>
          {shelves.map((f) => {
            const on = f === shelf;
            return (
              <Pressable key={f} onPress={() => setShelf(f)} onLongPress={() => colls.includes(f) && removeCollection(f)}
                style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2, flexDirection: 'row', gap: 6 }}>
                <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{f}</Text>
                <Text style={{ fontSize: 12, fontFamily: F.reg, color: on ? t.accentText : t.muted }}>{count(f)}</Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setCollModal(true)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: t.muted }}>
            <Text style={{ fontSize: 13, fontFamily: F.med, color: t.muted }}>+ Collection</Text>
          </Pressable>
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 16, marginBottom: 10 }}>
          <Pressable onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FilterIcon color={t.link} size={18} />
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.med }}>Sort: <Text style={{ color: t.link }}>{sort}</Text>{rstat !== 'Any' || source !== 'Any' ? <Text style={{ color: t.link }}> · filtered</Text> : null}</Text>
          </Pressable>
          <Pressable onPress={() => setGrid(!grid)}>
            <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>{grid ? 'Show as list' : 'Show as grid'}</Text>
          </Pressable>
        </View>

        {shown.length === 0 ? (
          <View style={{ marginHorizontal: 20, padding: 24, borderRadius: 20, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>
              {shelf === 'Comics' ? 'No comics yet. Import a CBZ file to read it here.' : books.length ? 'Nothing on this shelf yet.' : 'Your library is empty.'}
            </Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, textAlign: 'center', marginTop: 6 }}>
              {books.length ? 'Press and hold a book anywhere to move it onto a shelf.' : 'Import EPUB, TXT, HTML, Markdown or CBZ comic files, or find free books in Explore.'}
            </Text>
          </View>
        ) : grid ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 }}>
            {shown.map((b) => (
              <Pressable key={b.id} onPress={() => open(b.id)} onLongPress={() => setMenu(b)} style={{ width: '33.33%', padding: 6 }}>
                <Cover title={b.title} author={b.author} color={b.color} url={b.coverUrl} w={104} h={152} radius={16} />
                <Text numberOfLines={2} style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 6 }}>{b.title}</Text>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{b.favorite ? '♥ ' : ''}{status(b)}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          shown.map((b) => (
            <Pressable key={b.id} onPress={() => open(b.id)} onLongPress={() => setMenu(b)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginBottom: 10, padding: 10, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
              <Cover title={b.title} author={b.author} color={b.color} url={b.coverUrl} w={52} h={72} radius={12} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{b.favorite ? '♥ ' : ''}{b.title}</Text>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>{b.author} · {b.category ?? 'Novel'}</Text>
                <View style={{ height: 3, borderRadius: 2, backgroundColor: t.card2, marginTop: 7 }}>
                  <View style={{ width: `${Math.round(progressOf(b) * 100)}%`, height: 3, borderRadius: 2, backgroundColor: t.accent }} />
                </View>
              </View>
              <Text style={{ color: t.link, fontSize: 12, fontFamily: F.med }}>{status(b)}</Text>
            </Pressable>
          ))
        )}
        {shown.length > 0 && <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 12 }}>Press and hold a book for more options.</Text>}
      </ScrollView>

      {/* Book options */}
      <Modal visible={!!menu} transparent animationType="slide" onRequestClose={() => setMenu(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setMenu(null)} />
        {menu && (
          <View style={{ backgroundColor: t.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '80%' }}>
            <ScrollView>
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <Cover title={menu.title} author={menu.author} color={menu.color} url={menu.coverUrl} w={52} h={74} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{menu.title}</Text>
                  <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 2 }}>{menu.author}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Action t={t} label="Change cover" on={false} onPress={async () => { const u = await pickRaw(); if (u) { setCoverFor(menu); setMenu(null); setCoverSrc(u); } }} />
                {menu.coverUrl ? <Action t={t} label="Edit cover" on={false} onPress={() => { setCoverFor(menu); setMenu(null); setCoverSrc(menu.coverUrl!); }} /> : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <Action t={t} label={menu.favorite ? '♥ Favorited' : '♡ Favorite'} on={!!menu.favorite} onPress={() => patch(menu, { favorite: !menu.favorite })} />
                <Action t={t} label={menu.later ? '✓ Saved for later' : 'Save for later'} on={!!menu.later} onPress={() => patch(menu, { later: !menu.later })} />
              </View>
              <Text style={sec(t)}>SHELF</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {CATEGORIES.map((c) => {
                  const on = (menu.category ?? 'Novel') === c;
                  return (
                    <Pressable key={c} onPress={() => patch(menu, { category: c })} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? t.accent : t.card2 }}>
                      <Text style={{ color: on ? t.accentText : t.text, fontFamily: F.med, fontSize: 13 }}>{c}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={sec(t)}>COLLECTIONS</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {colls.map((c) => {
                  const on = !!menu.collections?.includes(c);
                  return (
                    <Pressable key={c} onPress={() => patch(menu, { collections: on ? (menu.collections ?? []).filter((x) => x !== c) : [...(menu.collections ?? []), c] })}
                      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? t.accent : t.card2 }}>
                      <Text style={{ color: on ? t.accentText : t.text, fontFamily: F.med, fontSize: 13 }}>{on ? '✓ ' : ''}{c}</Text>
                    </Pressable>
                  );
                })}
                <Pressable onPress={() => { setMenu(null); setCollModal(true); }} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: t.muted }}>
                  <Text style={{ color: t.muted, fontFamily: F.med, fontSize: 13 }}>+ New</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
                <Pressable onPress={() => { const id = menu.id; setMenu(null); open(id); }} style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: t.accentText, fontFamily: F.semi }}>Read</Text>
                </Pressable>
                <Pressable onPress={() => confirmDelete(menu)} style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#E5604D', fontFamily: F.semi }}>Remove</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      <Modal visible={collModal} transparent animationType="fade" onRequestClose={() => setCollModal(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 28 }} onPress={() => setCollModal(false)}>
          <Pressable style={{ backgroundColor: t.card, borderRadius: 22, padding: 20 }}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>New collection</Text>
            <TextInput autoFocus value={newColl} onChangeText={setNewColl} placeholder="For example: Summer reads" placeholderTextColor={t.muted} maxLength={30}
              style={{ marginTop: 14, height: 46, borderRadius: 14, backgroundColor: t.card2, color: t.text, paddingHorizontal: 14, fontFamily: F.reg }} />
            <Pressable onPress={addCollection} style={{ marginTop: 14, height: 46, borderRadius: 23, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontFamily: F.semi }}>Create</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <SortFilterSheet
        visible={sheet} onClose={() => setSheet(false)}
        onReset={() => { setSort('Recent'); setRstat('Any'); setSource('Any'); }}
        onChange={(k, v) => { if (k === 'sort') setSort(v as Sort); else if (k === 'status') setRstat(v as Status); else setSource(v as Source); }}
        groups={[
          { key: 'sort', title: 'Sort by', options: [...SORTS], value: sort },
          { key: 'status', title: 'Reading status', options: [...STATUS], value: rstat },
          { key: 'source', title: 'Source', options: [...SOURCE], value: source },
        ]}
      />
      <CoverEditor source={coverSrc} onCancel={() => setCoverSrc(null)} onSave={async (uri) => { if (coverFor) await updateBook(coverFor.id, { coverUrl: uri }); setCoverSrc(null); reload(); }} />
    </View>
  );
}

const sec = (t: { muted: string }) => ({ color: t.muted, fontSize: 11, letterSpacing: 1, fontFamily: F.semi, marginTop: 20, marginBottom: 10 }) as const;

function Action({ t, label, on, onPress }: { t: ReturnType<typeof useTheme>; label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: on ? t.accent : t.card2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: on ? t.accentText : t.text, fontFamily: F.med, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
