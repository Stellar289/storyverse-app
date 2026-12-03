import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import Ring from '../components/Ring';
import Avatar from '../components/Avatar';
import AuthorAvatar from '../components/AuthorAvatar';
import { ComicsIcon, CreateIcon, DownloadIcon, MarkerIcon, SearchIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import { AuthorInfo, topAuthors } from '../lib/catalog';
import { GBook, authorName, colorFor, coverUrl, fetchBooks, shortTitle } from '../lib/gutenberg';
import { GENRES } from '../lib/genres';
import { makeBook, parseFile } from '../lib/importer';
import { importComic, isComicFile } from '../lib/comics';
import { AppSettings, defaultApp, loadApp } from '../lib/settings';
import { Book, Note, addBook, loadBooks, loadNotes, loadVocab, readingStreak, readingToday } from '../lib/store';
import { Summary, ago, getDaily, listProjects } from '../lib/studio';
import { F, useTheme } from '../theme';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const pctOf = (b: Book) => (b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0);
const WPM = 230;
const AVATARS = ['#B4452F', '#2E5AA8', '#6B3A82', '#1F6F6B', '#8A2F4B', '#3A7D44', '#A8742E', '#3B6B7A'];

export default function Home() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [books, setBooks] = useState<Book[]>([]);
  const [project, setProject] = useState<Summary | undefined>();
  const [today, setToday] = useState(0);
  const [wrote, setWrote] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [notes, setNotes] = useState<Note[]>([]);
  const [picks, setPicks] = useState<GBook[]>([]);
  const [rows, setRows] = useState<{ title: string; topic: string; books: GBook[] }[]>([]);
  const [authors, setAuthors] = useState<AuthorInfo[]>([]);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then(setBooks);
    listProjects().then((l) => setProject(l[0]));
    readingToday().then(setToday);
    getDaily().then(setWrote);
    readingStreak().then(setStreak);
    loadNotes().then(setNotes);
    loadVocab().then((v) => setWordCount(v.length));
  }, []));

  useEffect(() => {
    (async () => {
      try {
        setAuthors(topAuthors(14));
        const fav = GENRES.filter((x) => app.genres.includes(x.name));
        const first = await fetchBooks(fav[0] ? { topic: fav[0].topic } : {});
        setPicks(first.results.slice(0, 10));
        const topics = (fav.length ? fav : GENRES.slice(0, 4)).slice(0, 3);
        const out: { title: string; topic: string; books: GBook[] }[] = [];
        for (const g of topics) {
          const p = await fetchBooks({ topic: g.topic });
          out.push({ title: g.name, topic: g.topic, books: p.results.slice(0, 12) });
        }
        setRows(out);
      } catch { /* the rest of the screen still works offline */ }
    })();
  }, [app.genres]);

  const upload = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      setBusy(true);
      if (isComicFile(res.assets[0].name)) { const cb = await importComic(res.assets[0].uri, res.assets[0].name); nav.navigate('Comic', { id: cb.id }); return; }
      const parsed = await parseFile(res.assets[0].uri, res.assets[0].name);
      const b = makeBook(parsed);
      await addBook(b, parsed.chapters);
      nav.navigate('Reader', { id: b.id });
    } catch (e: any) {
      Alert.alert('Could not import', e?.message ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const recent = books.filter((b) => b.lastReadAt && !b.finished).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const hero = recent[0];
  const readPct = Math.min(1, today / Math.max(1, app.dailyMinutes));
  const writePct = Math.min(1, wrote / Math.max(1, app.dailyWords));

  const carousel: CarouselItem[] = recent.slice(0, 8).map((b) => ({
    id: b.id, title: b.title,
    meta: `Ch. ${b.chapter + 1} · ${Math.max(1, Math.round((b.words * (1 - pctOf(b))) / WPM))} min left`,
    progress: pctOf(b), color: b.color, image: b.coverUrl,
  }));
  const pickItems: CarouselItem[] = picks.map((b) => ({
    id: String(b.id), title: shortTitle(b.title), meta: authorName(b), tag: 'Free', color: colorFor(b.id), image: coverUrl(b),
  }));

  const actions: [string, (p: { color: string; size?: number }) => React.ReactElement, [string, string], () => void][] = [
    ['Upload a book', DownloadIcon, ['#6FA8FF', '#3B64D6'], upload],
    ['Free comics', ComicsIcon, ['#FF8FAE', '#D13F6E'], () => nav.navigate('Comics')],
    ['Start writing', CreateIcon, ['#FFC066', '#E8741A'], () => nav.navigate('Create')],
    ['Saved words', MarkerIcon, ['#B39BFF', '#6D4AE0'], () => nav.navigate('Saved')],
  ];

  const recentActivity: { key: string; icon: string; title: string; sub: string; go: () => void }[] = [
    ...recent.slice(0, 2).map((b) => ({ key: 'b' + b.id, icon: '📖', title: b.title, sub: `Opened ${ago(b.lastReadAt!).replace('edited ', '')}`, go: () => nav.navigate('Reader', { id: b.id }) })),
    ...notes.slice(0, 2).map((n) => ({ key: 'n' + n.id, icon: n.kind === 'note' ? '✎' : '❝', title: n.text.slice(0, 70) + (n.text.length > 70 ? '…' : ''), sub: `${n.kind === 'favorite' ? 'Favorite passage' : n.kind === 'quote' ? 'Saved quote' : 'Note'} · ${n.bookTitle}`, go: () => nav.navigate('Saved', { tab: n.kind === 'quote' ? 'Quotes' : n.kind === 'note' ? 'Notes' : 'Favorites' }) })),
    ...(project ? [{ key: 'p', icon: '✍', title: project.title, sub: `Story · ${ago(project.updatedAt)}`, go: () => nav.navigate('Project', { pid: project.id }) }] : []),
  ];

  const head = (title: string, sub?: string, onAll?: () => void) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginHorizontal: 20, marginTop: 26 }}>
      <View>
        <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>{title}</Text>
        {sub ? <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {onAll && <Pressable onPress={onAll}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>See all</Text></Pressable>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg }}>{greeting()}</Text>
            <Text numberOfLines={1} style={{ color: t.text, fontSize: 26, fontFamily: F.semi, marginTop: 2 }}>{app.name}</Text>
          </View>
          {streak > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: t.card, marginRight: 10 }}>
              <Text style={{ fontSize: 14 }}>🔥</Text>
              <Text style={{ color: t.text, fontSize: 13, fontFamily: F.semi }}>{streak}</Text>
            </View>
          )}
          <Pressable onPress={() => nav.navigate('Profile')}>
            <Avatar uri={app.avatar} name={app.name} size={44} />
          </Pressable>
        </View>

        <Pressable onPress={() => nav.navigate('Search')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginTop: 16, height: 48, borderRadius: 24, backgroundColor: t.card, paddingHorizontal: 18 }}>
          <SearchIcon color={t.muted} size={20} />
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg }}>Search books, authors and genres</Text>
        </Pressable>

        {/* Quick actions */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 16 }}>
          {actions.map(([label, Icon, colors, go]) => (
            <Pressable key={label} onPress={go} style={{ flex: 1, alignItems: 'center' }}>
              <Grad colors={colors} style={{ width: '100%', aspectRatio: 1, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <View style={{ position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.16)', right: -20, top: -20 }} />
                {busy && label === 'Upload a book' ? <ActivityIndicator color="#fff" /> : <Icon color="#fff" size={28} />}
              </Grad>
              <Text numberOfLines={2} style={{ color: t.text, fontSize: 11.5, fontFamily: F.med, marginTop: 7, textAlign: 'center' }}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Continue reading */}
        {hero ? (
          <>
            {head('Continue reading', `${recent.length} in progress`, () => nav.navigate('Library'))}
            <FocusCarousel items={carousel} itemWidth={140} itemHeight={204} onPress={(i) => nav.navigate('Reader', { id: i.id })} />
            <Pressable onPress={() => nav.navigate('Reader', { id: hero.id })} style={{ marginHorizontal: 20, marginTop: -6, height: 50, borderRadius: 25, overflow: 'hidden' }}>
              <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Continue “{hero.title.length > 24 ? hero.title.slice(0, 24) + '…' : hero.title}”</Text>
              <Text style={{ color: t.accentText, fontSize: 15 }}>→</Text>
              </Grad>
            </Pressable>
          </>
        ) : (
          <Pressable onPress={() => nav.navigate('Explore')} style={{ marginHorizontal: 20, marginTop: 24, padding: 22, borderRadius: 24, backgroundColor: t.card2, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: t.accent, opacity: 0.14, right: -60, top: -80 }} />
            <Text style={{ color: t.text, fontSize: 20, fontFamily: F.serifMed }}>Your next story starts here</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 6 }}>Pick a free classic and it will wait here for you.</Text>
            <View style={{ alignSelf: 'flex-start', marginTop: 14, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 18, backgroundColor: t.accent }}>
              <Text style={{ color: t.accentText, fontFamily: F.semi }}>Find a book</Text>
            </View>
          </Pressable>
        )}

        {/* Goals */}
        <View style={{ flexDirection: 'row', gap: 12, marginHorizontal: 20, marginTop: 22 }}>
          <Pressable onPress={() => nav.navigate('Library')} style={{ flex: 1, padding: 16, borderRadius: 22, backgroundColor: t.card, alignItems: 'center' }}>
            <Ring progress={readPct} color={t.accent} grad={t.grad} track={t.border}>
              <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{Math.round(today)}</Text>
              <Text style={{ color: t.muted, fontSize: 10, fontFamily: F.reg }}>min</Text>
            </Ring>
            <Text style={{ color: t.text, fontSize: 13, fontFamily: F.med, marginTop: 10 }}>Reading today</Text>
            <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>goal {app.dailyMinutes} min</Text>
          </Pressable>
          <Pressable onPress={() => nav.navigate('Create')} style={{ flex: 1, padding: 16, borderRadius: 22, backgroundColor: t.card, alignItems: 'center' }}>
            <Ring progress={writePct} color={t.link} grad={['#FFD58A', '#F08A24']} track={t.border}>
              <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{wrote}</Text>
              <Text style={{ color: t.muted, fontSize: 10, fontFamily: F.reg }}>words</Text>
            </Ring>
            <Text style={{ color: t.text, fontSize: 13, fontFamily: F.med, marginTop: 10 }}>Writing today</Text>
            <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>goal {app.dailyWords} words</Text>
          </Pressable>
        </View>

        {/* Continue writing */}
        {head('Continue writing')}
        {project ? (
          <Pressable onPress={() => nav.navigate('Project', { pid: project.id })}
            style={{ marginHorizontal: 20, marginTop: 12, padding: 18, borderRadius: 24, backgroundColor: project.color, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.10)', right: -50, top: -70 }} />
            <View style={{ position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(0,0,0,0.16)', left: -40, bottom: -70 }} />
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, fontFamily: F.med, letterSpacing: 1 }}>{project.status.toUpperCase()} · {project.genre.toUpperCase()}</Text>
            <Text style={{ color: '#fff', fontSize: 22, fontFamily: F.serifMed, marginTop: 6 }}>{project.title}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>
              {project.words.toLocaleString()} words · {project.chapters} chapter{project.chapters === 1 ? '' : 's'} · {ago(project.updatedAt)}
            </Text>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 14 }}>
              <View style={{ width: `${Math.min(100, (project.words / Math.max(1, project.goal)) * 100)}%`, height: 5, borderRadius: 3, backgroundColor: '#fff' }} />
            </View>
          </Pressable>
        ) : (
          <Pressable onPress={() => nav.navigate('Create')} style={{ marginHorizontal: 20, marginTop: 12, padding: 20, borderRadius: 20, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>Start your first story in the Studio</Text>
          </Pressable>
        )}

        {/* Free stories, in the carousel */}
        {pickItems.length > 0 && (
          <>
            {head('Stories for you', 'Free to read, legally', () => nav.navigate('Explore'))}
            <FocusCarousel items={pickItems} itemWidth={150} itemHeight={218} onPress={(i) => { const b = picks.find((x) => String(x.id) === i.id); if (b) nav.navigate('Details', { book: b }); }} />
          </>
        )}

        {/* Rows by genre */}
        {rows.map((r) => (
          <View key={r.title}>
            {head(r.title, undefined, () => nav.navigate('Search', { topic: r.topic, title: r.title }))}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingTop: 12 }}>
              {r.books.map((b) => (
                <Pressable key={b.id} onPress={() => nav.navigate('Details', { book: b })} style={{ width: 112 }}>
                  <Cover title={shortTitle(b.title)} author={authorName(b)} color={colorFor(b.id)} url={coverUrl(b)} w={112} h={164} radius={16} />
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 7 }}>{shortTitle(b.title)}</Text>
                  <Text numberOfLines={1} style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{authorName(b)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ))}

        {/* Authors */}
        {authors.length > 0 && (
          <>
            {head('Authors to know', 'Tap an author to see their books')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingTop: 14 }}>
              {authors.map((a, i) => (
                <Pressable key={a.name} onPress={() => nav.navigate('Search', { query: a.display, title: a.display })} style={{ width: 78, alignItems: 'center' }}>
                  <AuthorAvatar name={a.display} color={AVATARS[i % AVATARS.length]} />
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 7 }}>{shortTitle(b.title)}</Text>
                  <Text numberOfLines={1} style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{authorName(b)}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ))}

        {/* Authors */}
        {authors.length > 0 && (
          <>
            {head('Authors to know', 'Tap an author to see their books')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingTop: 14 }}>
              {authors.map((a, i) => (
                <Pressable key={a.name} onPress={() => nav.navigate('Search', { query: a.display, title: a.display })} style={{ width: 78, alignItems: 'center' }}>
                  <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: AVATARS[i % AVATARS.length], alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 22, fontFamily: F.semi }}>{a.display.split(' ').map((w) => w[0]).slice(0, 2).join('')}</Text>
                  </View>
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 7, textAlign: 'center' }}>{a.display}</Text>
                  <Text style={{ color: t.muted, fontSize: 10, fontFamily: F.reg }}>{a.books} books</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {/* Genres */}
        {head('Browse genres')}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 12 }}>
          {GENRES.map((g) => (
            <Pressable key={g.name} onPress={() => nav.navigate('Search', { topic: g.topic, title: g.name })} style={{ width: 120, height: 76, borderRadius: 18, overflow: 'hidden', backgroundColor: g.color, justifyContent: 'flex-end', padding: 10 }}>
              {g.image ? <Image source={g.image} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} /> : null}
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
              <Text style={{ color: '#fff', fontSize: 14, fontFamily: F.semi }}>{g.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Recent activity */}
        {recentActivity.length > 0 && (
          <>
            {head('Recent activity')}
            <View style={{ marginHorizontal: 20, marginTop: 12, borderRadius: 22, backgroundColor: t.card, overflow: 'hidden' }}>
              {recentActivity.map((a, i) => (
                <Pressable key={a.key} onPress={a.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 16 }}>{a.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{a.title}</Text>
                    <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{a.sub}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {wordCount > 0 && (
          <Pressable onPress={() => nav.navigate('Saved')} style={{ marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 20, backgroundColor: t.card, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 14, fontFamily: F.med }}>{wordCount} word{wordCount === 1 ? '' : 's'} in your vocabulary</Text>
            <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>Review ›</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
