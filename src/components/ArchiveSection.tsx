import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Cover from './Cover';
import { ArchiveBook, downloadArchive, searchArchive } from '../lib/archive';
import { colorFor } from '../lib/gutenberg';
import { F, useTheme } from '../theme';

// "Search more free sources": extra books from Open Library and the Internet Archive.
export default function ArchiveSection({ query }: { query: string }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const [items, setItems] = useState<ArchiveBook[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [getting, setGetting] = useState<string | null>(null);
  const [pct, setPct] = useState(0);

  useEffect(() => { setItems(null); setErr(''); }, [query]);

  const go = async () => {
    setBusy(true); setErr('');
    try { setItems(await searchArchive(query)); } catch (e: any) { setErr(e?.message ?? 'Something went wrong.'); }
    setBusy(false);
  };

  const get = async (b: ArchiveBook) => {
    setGetting(b.ia); setPct(0);
    try {
      const book = await downloadArchive(b, setPct);
      nav.navigate('Reader', { id: book.id });
    } catch (e: any) {
      Alert.alert('Download failed', e?.message ?? 'Something went wrong.');
    }
    setGetting(null);
  };

  if (!query.trim()) return null;
  return (
    <View style={{ marginHorizontal: 20, marginTop: 16, marginBottom: 28 }}>
      {items === null ? (
        <Pressable onPress={go} disabled={busy} style={{ padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>Not finding it? Search more free sources</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>Open Library and the Internet Archive: openly available books only</Text>
          {busy ? <ActivityIndicator style={{ marginTop: 10, alignSelf: 'flex-start' }} color={t.accent} /> : null}
          {err ? <Text style={{ color: '#E5604D', fontSize: 13, marginTop: 8 }}>{err}</Text> : null}
        </Pressable>
      ) : (
        <>
          <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi, marginBottom: 4 }}>More free books</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginBottom: 8 }}>From Open Library and the Internet Archive</Text>
          {items.length === 0 && <Text style={{ color: t.muted, fontFamily: F.reg }}>Nothing found there either.</Text>}
          {items.map((b) => (
            <View key={b.ia} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <Cover title={b.title} author={b.author} color={colorFor(b.ia.length * 97 + b.ia.charCodeAt(0))} url={b.cover} w={46} h={64} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{b.title}</Text>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{b.author}{b.year ? ` · ${b.year}` : ''}</Text>
              </View>
              <Pressable onPress={() => get(b)} disabled={!!getting} style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 18, backgroundColor: t.accent, opacity: getting && getting !== b.ia ? 0.4 : 1 }}>
                {getting === b.ia ? <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 12 }}>{Math.round(pct * 100)}%</Text> : <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 13 }}>Read</Text>}
              </Pressable>
            </View>
          ))}
        </>
      )}
    </View>
  );
}
