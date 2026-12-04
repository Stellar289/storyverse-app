import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, CloseIcon, Glyph } from '../components/Icons';
import { Note, VocabWord, loadNotes, loadVocab, removeNote, removeWord } from '../lib/store';
import { F, useTheme } from '../theme';

const TABS = ['Words', 'Quotes', 'Notes', 'Favorites'] as const;
type Tab = (typeof TABS)[number];
const KIND: Record<string, Note['kind']> = { Quotes: 'quote', Notes: 'note', Favorites: 'favorite' };

export default function Saved({ route }: { route: { params?: { tab?: Tab } } }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'Words');
  const [q, setQ] = useState('');
  const [words, setWords] = useState<VocabWord[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const reload = useCallback(async () => {
    const [w, n] = await Promise.all([loadVocab(), loadNotes()]);
    setWords(w); setNotes(n);
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const s = q.trim().toLowerCase();
  const wordList = useMemo(() => words.filter((w) => !s || `${w.word} ${w.definition} ${w.bookTitle ?? ''}`.toLowerCase().includes(s)), [words, s]);
  const noteList = useMemo(
    () => notes.filter((n) => n.kind === KIND[tab] && (!s || `${n.text} ${n.note ?? ''} ${n.bookTitle}`.toLowerCase().includes(s))),
    [notes, tab, s],
  );
  const counts: Record<Tab, number> = {
    Words: words.length, Quotes: notes.filter((n) => n.kind === 'quote').length,
    Notes: notes.filter((n) => n.kind === 'note').length, Favorites: notes.filter((n) => n.kind === 'favorite').length,
  };

  const del = (what: string, fn: () => Promise<void>) =>
    Alert.alert(`Delete ${what}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await fn(); reload(); } },
    ]);

  const empty = (
    <View style={{ margin: 20, padding: 24, borderRadius: 20, backgroundColor: t.card, alignItems: 'center' }}>
      <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>{s ? 'Nothing matches your search.' : `No ${tab.toLowerCase()} yet.`}</Text>
      <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, textAlign: 'center', marginTop: 6 }}>
        {tab === 'Words' ? 'While reading, press and hold a paragraph, open Words, tap a word and choose Save word.' : 'While reading, press and hold a paragraph to save it here.'}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Saved</Text>
      </View>
      <TextInput value={q} onChangeText={setQ} placeholder="Search words, quotes and notes" placeholderTextColor={t.muted}
        style={{ marginHorizontal: 20, marginTop: 14, height: 44, borderRadius: 22, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg }} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginTop: 12, marginBottom: 8 }}>
        {TABS.map((k) => {
          const on = k === tab;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
              <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{k} {counts[k]}</Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'Words' ? (
        <FlatList
          data={wordList} keyExtractor={(w) => w.word} ListEmptyComponent={empty} contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item: w }) => (
            <View style={{ marginHorizontal: 20, marginTop: 10, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontSize: 19, fontFamily: F.serifMed }}>{w.word}</Text>
                  <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{[w.phonetic, w.partOfSpeech].filter(Boolean).join(' · ')}</Text>
                </View>
                <Pressable onPress={() => Speech.speak(w.word, { language: 'en-US' })} hitSlop={10} style={{ marginRight: 16 }}><Glyph name="speaker" color={t.muted} size={20} /></Pressable>
                <Pressable onPress={() => del('word', () => removeWord(w.word))} hitSlop={10}><CloseIcon color={t.muted} size={18} /></Pressable>
              </View>
              {w.definition ? <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, fontFamily: F.reg, marginTop: 8 }}>{w.definition}</Text> : null}
              {w.synonyms.length > 0 && <Text style={{ color: t.link, fontSize: 12, fontFamily: F.reg, marginTop: 6 }}>Synonyms: {w.synonyms.slice(0, 5).join(', ')}</Text>}
              {w.context ? <Text style={{ color: t.muted, fontSize: 12, fontStyle: 'italic', fontFamily: F.reg, marginTop: 8 }}>“{w.context}”{w.bookTitle ? ` · ${w.bookTitle}` : ''}</Text> : null}
            </View>
          )}
        />
      ) : (
        <FlatList
          data={noteList} keyExtractor={(n) => n.id} ListEmptyComponent={empty} contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item: n }) => (
            <Pressable onPress={() => nav.navigate('Reader', { id: n.bookId })} onLongPress={() => del('item', () => removeNote(n.id))}
              style={{ marginHorizontal: 20, marginTop: 10, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
              <Text style={{ color: t.text, fontSize: 15, lineHeight: 23, fontFamily: F.serif }}>“{n.text.length > 400 ? n.text.slice(0, 400) + '…' : n.text}”</Text>
              {n.note ? <Text style={{ color: t.accent, fontSize: 14, lineHeight: 20, fontFamily: F.reg, marginTop: 10 }}>{n.note}</Text> : null}
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 10 }}>{n.bookTitle} · {n.chapterTitle}</Text>
            </Pressable>
          )}
          ListFooterComponent={noteList.length ? <Text style={{ color: t.muted, fontSize: 11, textAlign: 'center', marginTop: 14, fontFamily: F.reg }}>Tap to open the book. Press and hold to delete.</Text> : null}
        />
      )}
    </View>
  );
}
