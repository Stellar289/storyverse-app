import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, Alert, Pressable, ScrollView, Text, View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import { Book, addBook, deleteBook, getReadingMinutes, loadBooks } from '../lib/store';
import { makeBook, parseFile } from '../lib/importer';
import { F, useTheme } from '../theme';

const FILTERS = ['All', 'Novels', 'Comics', 'Downloads', 'History'] as const;
type Filter = (typeof FILTERS)[number];
const WPM = 230;

const progressOf = (b: Book) => (b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0);

export default function Library() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [books, setBooks] = useState<Book[]>([]);
  const [minutes, setMinutes] = useState(0);
  const [filter, setFilter] = useState<Filter>('All');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setBooks(await loadBooks());
    setMinutes(await getReadingMinutes());
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const importBook = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      const file = res.assets[0];
      setBusy(true);
      const parsed = await parseFile(file.uri, file.name);
      await addBook(makeBook(parsed), parsed.chapters);
      await reload();
    } catch (e: any) {
      Alert.alert('Could not import', e?.message ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = (b: Book) =>
    Alert.alert('Remove book?', `"${b.title}" will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await deleteBook(b.id); reload(); } },
    ]);

  const open = (id: string) => nav.navigate('Reader', { id });

  const recent = books.filter((b) => b.lastReadAt).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const carousel: CarouselItem[] = recent.map((b) => ({
    id: b.id,
    title: b.title,
    meta: `Ch. ${b.chapter + 1} · ${Math.max(1, Math.round((b.words * (1 - progressOf(b))) / WPM))} min left`,
    progress: progressOf(b),
    color: b.color,
  }));

  let shown = books;
  if (filter === 'Comics') shown = [];
  if (filter === 'History') shown = recent;

  const finished = books.filter((b) => b.finished).length;
  const hours = minutes >= 60 ? `${(minutes / 60).toFixed(1)}h` : `${Math.round(minutes)}m`;

  const pill = (b: Book) =>
    b.finished ? 'Finished' : b.lastReadAt ? 'Reading' : 'Saved';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>
            Story <Text style={{ color: t.link }}>Verse</Text>
          </Text>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.card2, borderWidth: 2, borderColor: t.link }} />
        </View>
        <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi, marginHorizontal: 20, marginTop: 16 }}>Library</Text>
        <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginHorizontal: 20, marginTop: 4 }}>
          Your reading collection, all in one place.
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 14 }}>
          {FILTERS.map((f) => {
            const on = f === filter;
            return (
              <Pressable key={f} onPress={() => setFilter(f)}
                style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
                <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{f}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ flexDirection: 'row', marginHorizontal: 20, marginTop: 14, paddingVertical: 14, borderRadius: 18, backgroundColor: t.card }}>
          {[[String(books.length), 'Saved'], [hours, 'Reading time'], [String(finished), 'Finished']].map(([v, l]) => (
            <View key={l} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{v}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{l}</Text>
            </View>
          ))}
        </View>

        {carousel.length > 0 && filter !== 'Comics' && (
          <>
            <View style={{ marginHorizontal: 20, marginTop: 20 }}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Continue Reading</Text>
            </View>
            <FocusCarousel items={carousel} itemWidth={124} itemHeight={176} onPress={(i) => open(i.id)} />
          </>
        )}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 12, marginBottom: 10 }}>
          <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>My Library</Text>
          <Pressable onPress={importBook} disabled={busy}
            style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: 14, backgroundColor: t.accent }}>
            {busy ? <ActivityIndicator color={t.accentText} /> :
              <Text style={{ color: t.accentText, fontSize: 13, fontFamily: F.semi }}>+ Import</Text>}
          </Pressable>
        </View>

        {shown.length === 0 && (
          <View style={{ marginHorizontal: 20, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>
              {filter === 'Comics' ? 'Comic reading is coming soon.' : filter === 'History' ? 'Books you open will show up here.' : 'No books yet.'}
            </Text>
            {filter !== 'Comics' && filter !== 'History' && (
              <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, textAlign: 'center', marginTop: 6 }}>
                Tap Import to add an EPUB or TXT file from your phone.
              </Text>
            )}
          </View>
        )}

        {shown.map((b) => (
          <Pressable key={b.id} onPress={() => open(b.id)} onLongPress={() => confirmDelete(b)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, height: 68 }}>
            <View style={{ width: 46, height: 60, borderRadius: 8, backgroundColor: b.color, padding: 5, justifyContent: 'flex-end' }}>
              <Text numberOfLines={3} style={{ color: '#fff', fontSize: 8, fontFamily: F.semi }}>{b.title}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{b.title}</Text>
              <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>
                {b.author} · {b.chapterCount} chapters
              </Text>
            </View>
            <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: pill(b) === 'Reading' ? t.accent : t.card2 }}>
              <Text style={{ fontSize: 12, fontFamily: F.med, color: pill(b) === 'Reading' ? t.accentText : t.link }}>{pill(b)}</Text>
            </View>
          </Pressable>
        ))}
        {shown.length > 0 && (
          <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 8 }}>
            Press and hold a book to remove it.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}
