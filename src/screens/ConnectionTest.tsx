import React, { useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { HEADERS } from '../lib/net';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'ConnectionTest'>;
type Result = { label: string; ok: boolean; note: string };

const TESTS: [string, string][] = [
  ['Catalogue: popular books', 'https://gutendex.com/books/?languages=en'],
  ['Catalogue: search', 'https://gutendex.com/books/?languages=en&search=pride'],
  ['Catalogue: genre', 'https://gutendex.com/books/?languages=en&topic=romance'],
  ['Book cover picture', 'https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg'],
  ['Book file (EPUB)', 'https://www.gutenberg.org/ebooks/1342.epub.noimages'],
  ['Project Gutenberg site', 'https://www.gutenberg.org/'],
  ['Mirror 1 (pglaf)', 'https://gutenberg.pglaf.org/1/3/4/1342/1342-0.txt'],
  ['Mirror 2 (Waterloo)', 'https://mirror.csclub.uwaterloo.ca/gutenberg/1/3/4/1342/1342-0.txt'],
  ['Mirror 3 (mirrorservice)', 'https://www.mirrorservice.org/sites/ftp.ibiblio.org/pub/docs/books/gutenberg/1/3/4/1342/1342-0.txt'],
  ['Open Library', 'https://openlibrary.org/search.json?q=pride&limit=1'],
  ['Open Library covers', 'https://covers.openlibrary.org/b/id/240727-M.jpg'],
  ['Internet Archive', 'https://archive.org/'],
];

async function probe(url: string): Promise<{ ok: boolean; note: string }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 30000);
  const t0 = Date.now();
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { ...HEADERS, Range: 'bytes=0-1023' } });
    const ms = Date.now() - t0;
    ctl.abort(); // we only need the answer, not the whole file
    return { ok: res.status === 200 || res.status === 206, note: `HTTP ${res.status} · ${(ms / 1000).toFixed(1)} s` };
  } catch (e: any) {
    return { ok: false, note: e?.name === 'AbortError' ? 'No answer after 30 s' : `Failed: ${String(e?.message ?? e).slice(0, 50)}` };
  } finally {
    clearTimeout(timer);
  }
}

export default function ConnectionTest({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true); setResults([]);
    const out: Result[] = [];
    for (const [label, url] of TESTS) {
      const r = await probe(url);
      out.push({ label, ...r });
      setResults([...out]);
    }
    setRunning(false);
  };

  const share = () => Share.share({ message: ['Story Verse connection test', ...results.map((r) => `${r.ok ? 'OK ' : 'FAIL'} ${r.label}: ${r.note}`)].join('\n') });

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Connection test</Text>
        </View>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21, fontFamily: F.reg, margin: 20 }}>
          Checks whether this phone can reach the free book services the app uses. If books, covers or downloads fail, run this and share the result.
        </Text>
        <Pressable onPress={run} disabled={running} style={{ marginHorizontal: 20, height: 52, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: running ? 0.6 : 1 }}>
          <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>{running ? 'Testing…' : 'Run test'}</Text>
        </Pressable>
        <View style={{ marginHorizontal: 20, marginTop: 18, borderRadius: 18, backgroundColor: t.card, overflow: 'hidden' }}>
          {results.length === 0 && <Text style={{ color: t.muted, padding: 16, fontFamily: F.reg }}>No results yet.</Text>}
          {results.map((r, i) => (
            <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: i === results.length - 1 ? 0 : 1, borderBottomColor: t.border }}>
              <Text style={{ fontSize: 18, color: r.ok ? '#4CAF7A' : '#E5736F' }}>{r.ok ? '✓' : '✗'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{r.label}</Text>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{r.note}</Text>
              </View>
            </View>
          ))}
        </View>
        {results.length > 0 && !running && (
          <Pressable onPress={share} style={{ marginHorizontal: 20, marginTop: 14, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Share results</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
