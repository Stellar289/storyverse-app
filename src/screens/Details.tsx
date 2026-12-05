import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import { BackIcon, CheckIcon, DownloadIcon } from '../components/Icons';
import { downloadBook, findLocal } from '../lib/download';
import {
  GBook, authorName, colorFor, compact, coverUrl, fetchBooks, shortTitle, synopsis, tags,
} from '../lib/gutenberg';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Details'>;

export default function Details({ route, navigation }: Props) {
  const { book } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [localId, setLocalId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [similar, setSimilar] = useState<GBook[]>([]);

  useEffect(() => {
    setLocalId(null); setSimilar([]);
    findLocal(book.id).then((b) => setLocal(b?.id ?? null));
    const topic = tags(book)[0];
    if (topic) {
      fetchBooks({ topic }).then((p) => setSimilar(p.results.filter((x) => x.id !== book.id).slice(0, 8))).catch(() => {});
    }
    function setLocal(id: string | null) { setLocalId(id); }
  }, [book]);

  const busy = progress !== null;

  const get = async (thenRead: boolean) => {
    if (busy) return;
    try {
      setProgress(0);
      const b = await downloadBook(book, setProgress);
      setLocalId(b.id);
      if (thenRead) navigation.navigate('Reader', { id: b.id });
    } catch (e: any) {
      Alert.alert('Could not download', e?.message ?? 'Something went wrong.');
    } finally {
      setProgress(null);
    }
  };

  const primary = async () => {
    if (localId) navigation.navigate('BookInfo', { id: localId });
    else await get(true);
  };

  const label = busy
    ? `Downloading ${Math.round((progress ?? 0) * 100)}%`
    : localId ? 'Start reading' : 'Download and read';

  const stats: [string, string][] = [
    [compact(book.download_count), 'Reads'],
    [(book.languages[0] ?? 'en').toUpperCase(), 'Language'],
    [book.formats['application/epub+zip'] ? 'EPUB' : 'TXT', 'Format'],
  ];

  const items: CarouselItem[] = similar.map((b) => ({
    id: String(b.id), title: shortTitle(b.title), color: colorFor(b.id), image: coverUrl(b),
  }));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ alignSelf: 'flex-start' }}><BackIcon color={t.text} /></Pressable>
      </View>
      <View style={{ alignItems: 'center', marginTop: 6 }}>
        <Cover title={shortTitle(book.title)} author={authorName(book)} color={colorFor(book.id)} url={coverUrl(book)} w={150} h={220} radius={14} font={20} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 14, paddingHorizontal: 20 }}>
        <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi, textAlign: 'center' }}>{shortTitle(book.title)}</Text>
        <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>by {authorName(book)}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 }}>
          {tags(book).map((x) => (
            <View key={x} style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2 }}>
              <Text style={{ color: t.link, fontSize: 12, fontFamily: F.reg }}>{x.length > 28 ? `${x.slice(0, 26)}…` : x}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', marginHorizontal: 20, marginTop: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: t.card }}>
        {stats.map(([v, l]) => (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{v}</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{l}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 18 }}>
        <Pressable onPress={primary} style={{ flex: 1, height: 52, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.7 : 1 }}>
          <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>{label}</Text>
        </Pressable>
        <Pressable onPress={() => get(false)} disabled={busy || !!localId}
          style={{ width: 52, height: 52, borderRadius: 16, borderWidth: 1.5, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
          {localId ? <CheckIcon color={t.link} /> : <DownloadIcon color={t.text} />}
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginTop: 22, marginBottom: 8 }}>Synopsis</Text>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 22, fontFamily: F.reg }}>{synopsis(book)}</Text>
      </View>

      {items.length > 0 && (
        <>
          <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>More like this</Text>
          <FocusCarousel items={items} itemWidth={144} itemHeight={204}
            onPress={(i) => { const b = similar.find((x) => String(x.id) === i.id); if (b) navigation.push('Details', { book: b }); }} />
        </>
      )}
    </ScrollView>
  );
}
