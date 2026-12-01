import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import { CreateIcon, ExploreIcon, LibraryIcon, SearchIcon } from '../components/Icons';
import { GBook, authorName, colorFor, coverUrl, fetchBooks, shortTitle } from '../lib/gutenberg';
import { GENRES } from '../lib/genres';
import { AppSettings, defaultApp, loadApp } from '../lib/settings';
import { Book, loadBooks, readingToday } from '../lib/store';
import { Summary, ago, listProjects } from '../lib/studio';
import { F, useTheme } from '../theme';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const pctOf = (b: Book) => (b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0);

export default function Home() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [books, setBooks] = useState<Book[]>([]);
  const [project, setProject] = useState<Summary | undefined>();
  const [today, setToday] = useState(0);
  const [picks, setPicks] = useState<GBook[]>([]);

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then(setBooks);
    listProjects().then((l) => setProject(l[0]));
    readingToday().then(setToday);
  }, []));

  // "Curated for you": the first favorite genre, or the most popular books
  useEffect(() => {
    (async () => {
      try {
        const g = GENRES.find((x) => app.genres.includes(x.name));
        const page = await fetchBooks(g ? { topic: g.topic } : {});
        setPicks(page.results.slice(0, 10));
      } catch { /* the rest of the screen still works offline */ }
    })();
  }, [app.genres]);

  const recent = books.filter((b) => b.lastReadAt).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const hero = recent[0];
  const featured = !hero ? picks[0] : undefined;
  const pct = Math.min(1, today / Math.max(1, app.dailyMinutes));

  const tiles: [string, React.ReactNode, () => void][] = [
    ['Explore', <ExploreIcon key="e" color={t.accent} />, () => nav.navigate('Explore')],
    ['Library', <LibraryIcon key="l" color={t.accent} />, () => nav.navigate('Library')],
    ['Studio', <CreateIcon key="c" color={t.accent} />, () => nav.navigate('Create')],
    ['Search', <SearchIcon key="s" color={t.accent} size={24} />, () => nav.navigate('Search')],
  ];

  const heroColor = hero?.color ?? (featured ? colorFor(featured.id) : '#2E5AA8');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>Story <Text style={{ color: t.link }}>Verse</Text></Text>
          <Text style={{ color: t.text, fontSize: 28, lineHeight: 34, fontFamily: F.semi, marginTop: 14 }}>{greeting()}, {app.name}</Text>
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>Discover your next great read.</Text>
        </View>

        {/* Hero */}
        {(hero || featured) && (
          <Pressable
            onPress={() => (hero ? nav.navigate('Reader', { id: hero.id }) : featured && nav.navigate('Details', { book: featured }))}
            style={{ marginHorizontal: 20, marginTop: 18, borderRadius: 26, backgroundColor: heroColor, padding: 20, minHeight: 190, overflow: 'hidden' }}
          >
            <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.10)', right: -70, top: -90 }} />
            <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(0,0,0,0.18)', left: -60, bottom: -110 }} />
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View style={{ alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' }}>
                  <Text style={{ color: '#fff', fontSize: 11, fontFamily: F.med }}>{hero ? 'Continue reading' : 'Featured story'}</Text>
                </View>
                <Text numberOfLines={3} style={{ color: '#fff', fontSize: 24, lineHeight: 29, fontFamily: F.serifMed, marginTop: 12 }}>
                  {hero ? hero.title : shortTitle(featured!.title)}
                </Text>
                <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: F.reg, marginTop: 6 }}>
                  {hero ? hero.author : authorName(featured!)}
                </Text>
                {hero && (
                  <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 14, width: '90%' }}>
                    <View style={{ width: `${pctOf(hero) * 100}%`, height: 5, borderRadius: 3, backgroundColor: '#fff' }} />
                  </View>
                )}
                <View style={{ alignSelf: 'flex-start', marginTop: 16, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#fff' }}>
                  <Text style={{ color: '#0A1830', fontSize: 14, fontFamily: F.semi }}>{hero ? 'Read on  →' : 'Read now  →'}</Text>
                </View>
              </View>
              <View style={{ transform: [{ rotate: '6deg' }], shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
                <Cover
                  title={hero ? hero.title : shortTitle(featured!.title)}
                  author={hero ? hero.author : authorName(featured!)}
                  color={heroColor}
                  url={hero ? hero.coverUrl : coverUrl(featured!)}
                  w={104} h={150} radius={12}
                />
              </View>
            </View>
          </Pressable>
        )}

        {/* Quick actions */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 18 }}>
          {tiles.map(([label, icon, go]) => (
            <Pressable key={label} onPress={go} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, backgroundColor: t.card }}>
              {icon}
              <Text style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 8 }}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Reading goal */}
        <View style={{ marginHorizontal: 20, marginTop: 14, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>Today's reading goal</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg }}>{Math.round(today)} of {app.dailyMinutes} min</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 10 }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
          </View>
        </View>

        {/* Curated */}
        {picks.length > 0 && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 20, marginTop: 22 }}>
              <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>Curated for you</Text>
              <Pressable onPress={() => nav.navigate('Explore')}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>See all</Text></Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 20, paddingTop: 12 }}>
              {picks.map((b) => (
                <Pressable key={b.id} onPress={() => nav.navigate('Details', { book: b })}>
                  <Cover title={shortTitle(b.title)} author={authorName(b)} color={colorFor(b.id)} url={coverUrl(b)} w={118} h={172} radius={18} />
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {/* Continue reading list */}
        <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Continue reading</Text>
        {recent.length === 0 ? (
          <View style={{ margin: 20, marginBottom: 0, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>Nothing in progress yet.</Text>
            <Pressable onPress={() => nav.navigate('Explore')} style={{ marginTop: 14, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 14, backgroundColor: t.accent }}>
              <Text style={{ color: t.accentText, fontFamily: F.semi }}>Find a book</Text>
            </Pressable>
          </View>
        ) : (
          recent.slice(0, 3).map((b) => (
            <Pressable key={b.id} onPress={() => nav.navigate('Reader', { id: b.id })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginTop: 12, padding: 12, borderRadius: 20, backgroundColor: t.card }}>
              <Cover title={b.title} author={b.author} color={b.color} url={b.coverUrl} w={52} h={74} radius={10} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{b.title}</Text>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>Chapter {b.chapter + 1} of {b.chapterCount}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                  <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: t.border }}>
                    <View style={{ width: `${pctOf(b) * 100}%`, height: 5, borderRadius: 3, backgroundColor: t.accent }} />
                  </View>
                  <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{Math.round(pctOf(b) * 100)}%</Text>
                </View>
              </View>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: t.accentText, fontSize: 16 }}>▶</Text>
              </View>
            </Pressable>
          ))
        )}

        <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Continue writing</Text>
        {project ? (
          <Pressable onPress={() => nav.navigate('Project', { pid: project.id })}
            style={{ marginHorizontal: 20, marginTop: 12, padding: 18, borderRadius: 22, backgroundColor: project.color, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.10)', right: -50, top: -60 }} />
            <Text style={{ color: '#fff', fontSize: 11, fontFamily: F.reg }}>{project.status}</Text>
            <Text style={{ color: '#fff', fontSize: 20, fontFamily: F.serifMed, marginTop: 6 }}>{project.title}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>
              {project.words.toLocaleString()} words · {project.chapters} chapter{project.chapters === 1 ? '' : 's'} · {ago(project.updatedAt)}
            </Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => nav.navigate('Create')} style={{ marginHorizontal: 20, marginTop: 12, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>Start your first story in the Studio</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
