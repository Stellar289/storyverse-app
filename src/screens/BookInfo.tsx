import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import FillImage from '../components/FillImage';
import { Grad } from '../components/Grad';
import { BackIcon, BookOpenIcon, ClockIcon } from '../components/Icons';
import { Book, Chapter, loadBooks, loadChapters, updateBook } from '../lib/store';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

// The page shown before reading a book you already have: cover, synopsis, where you are, and the chapters.
export default function BookInfo({ route, navigation }: NativeStackScreenProps<RootParams, 'BookInfo'>) {
  const { id } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [more, setMore] = useState(false);

  useFocusEffect(useCallback(() => {
    loadBooks().then((l) => setBook(l.find((b) => b.id === id) ?? null));
    loadChapters(id).then(setChapters).catch(() => {});
  }, [id]));

  if (!book) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const isComic = !!book.comicPages;
  const pct = book.chapterCount ? Math.min(1, (book.chapter + book.scroll) / book.chapterCount) : 0;
  const started = !!book.lastReadAt || pct > 0.005;
  const left = Math.max(1, Math.round(((1 - pct) * book.words) / 230));
  // A synopsis the book carried with it, or the opening lines of the first chapter.
  const opening = chapters[0]?.paras.find((p) => p.length > 80)?.slice(0, 420);
  const synopsis = book.synopsis || (opening ? `${opening}${opening.length >= 420 ? '...' : ''}` : isComic ? 'A comic you saved to read offline.' : 'No description is available for this book yet.');

  const read = async (chapter?: number) => {
    if (chapter !== undefined) await updateBook(book.id, { chapter, scroll: 0 });
    navigation.navigate('Reader', { id: book.id });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <View style={{ paddingTop: insets.top + 12, paddingBottom: 26, alignItems: 'center', overflow: 'hidden' }}>
          {book.coverUrl ? <FillImage source={{ uri: book.coverUrl }} opacity={0.5} /> : <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: book.color }} />}
          <LinearGradient colors={['rgba(0,0,0,0.25)', t.bg]} locations={[0, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ alignSelf: 'stretch', paddingHorizontal: 20 }}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(8,10,24,0.45)', alignItems: 'center', justifyContent: 'center' }}><BackIcon color="#fff" size={20} /></Pressable>
          </View>
          <View style={{ marginTop: 8, elevation: 8, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, borderRadius: 16 }}>
            <Cover title={book.title} author={book.author} color={book.color} url={book.coverUrl} w={160} h={236} radius={16} font={20} />
          </View>
          <Text numberOfLines={3} style={{ color: t.text, fontSize: 24, fontFamily: F.semi, textAlign: 'center', marginTop: 18, paddingHorizontal: 24 }}>{book.title}</Text>
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>{book.author ? `by ${book.author}` : 'Unknown author'}</Text>
          {book.category ? <View style={{ marginTop: 10, paddingVertical: 5, paddingHorizontal: 13, borderRadius: 14, backgroundColor: t.card2 }}><Text style={{ color: t.link, fontSize: 12, fontFamily: F.med }}>{book.category}</Text></View> : null}
        </View>

        <View style={{ flexDirection: 'row', marginHorizontal: 20, paddingVertical: 14, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
          {[[isComic ? `${book.comicPages}` : `${book.chapterCount}`, isComic ? 'Pages' : 'Chapters'], [`${Math.round(pct * 100)}%`, 'Done'], [started ? `${left}m` : `${Math.round(book.words / 230)}m`, started ? 'Left' : 'To read']].map(([v, l]) => (
            <View key={l} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>{v}</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{l}</Text>
            </View>
          ))}
        </View>

        {started && !isComic ? (
          <View style={{ marginHorizontal: 20, marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}><ClockIcon color={t.accent} size={22} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>You are at</Text>
              <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>Chapter {book.chapter + 1}{chapters[book.chapter]?.title ? ` · ${chapters[book.chapter].title}` : ''}</Text>
            </View>
          </View>
        ) : null}

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Synopsis</Text>
        <Text numberOfLines={more ? undefined : 5} style={{ color: t.muted, fontSize: 14, lineHeight: 22, fontFamily: F.reg, marginHorizontal: 20, marginTop: 8 }}>{synopsis}</Text>
        {synopsis.length > 220 ? <Pressable onPress={() => setMore(!more)}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginHorizontal: 20, marginTop: 6 }}>{more ? 'Show less' : 'Read more'}</Text></Pressable> : null}

        {!isComic && chapters.length > 1 ? (
          <>
            <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Chapters</Text>
            <View style={{ marginHorizontal: 20, marginTop: 10, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, overflow: 'hidden' }}>
              {chapters.slice(0, 60).map((c, i) => {
                const here = i === book.chapter && started;
                return (
                  <Pressable key={i} onPress={() => read(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: t.border, backgroundColor: here ? t.card2 : 'transparent' }}>
                    <Text style={{ width: 26, color: here ? t.accent : t.muted, fontSize: 13, fontFamily: F.semi }}>{i + 1}</Text>
                    <Text numberOfLines={1} style={{ flex: 1, color: t.text, fontSize: 14, fontFamily: here ? F.semi : F.reg }}>{c.title}</Text>
                    {i < book.chapter ? <Text style={{ color: t.link, fontSize: 11, fontFamily: F.med }}>Read</Text> : here ? <Text style={{ color: t.accent, fontSize: 11, fontFamily: F.semi }}>Here</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: t.bg + 'EE' }}>
        <Pressable onPress={() => read()} style={{ height: 56, borderRadius: 20, overflow: 'hidden' }}>
          <Grad diagonal={false} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <BookOpenIcon color={t.accentText} size={22} />
            <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>{started ? (isComic ? 'Continue reading' : `Continue reading, chapter ${book.chapter + 1}`) : 'Start reading'}</Text>
          </Grad>
        </Pressable>
      </View>
    </View>
  );
}
