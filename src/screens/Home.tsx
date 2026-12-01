import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import { AppSettings, defaultApp, loadApp } from '../lib/settings';
import { Book, loadBooks, readingToday } from '../lib/store';
import { Summary, ago, listProjects } from '../lib/studio';
import { F, useTheme } from '../theme';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export default function Home() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [books, setBooks] = useState<Book[]>([]);
  const [project, setProject] = useState<Summary | undefined>();
  const [today, setToday] = useState(0);

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then(setBooks);
    listProjects().then((l) => setProject(l[0]));
    readingToday().then(setToday);
  }, []));

  const recent = books.filter((b) => b.lastReadAt).sort((a, b) => b.lastReadAt! - a.lastReadAt!);
  const items: CarouselItem[] = recent.map((b) => ({
    id: b.id, title: b.title, color: b.color, image: b.coverUrl,
    progress: b.chapterCount ? (b.chapter + b.scroll) / b.chapterCount : 0,
  }));
  const pct = Math.min(1, today / Math.max(1, app.dailyMinutes));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>Story <Text style={{ color: t.link }}>Verse</Text></Text>
          <Text style={{ color: t.text, fontSize: 28, fontFamily: F.semi, marginTop: 16 }}>{greeting()}, {app.name}</Text>
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>Pick up where you left off.</Text>
        </View>

        <View style={{ marginHorizontal: 20, marginTop: 18, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.reg }}>Today's reading goal</Text>
            <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg }}>{Math.round(today)} of {app.dailyMinutes} min</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 10 }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
          </View>
        </View>

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 20 }}>Continue Reading</Text>
        {items.length > 0 ? (
          <FocusCarousel items={items} itemWidth={124} itemHeight={176} onPress={(i) => nav.navigate('Reader', { id: i.id })} />
        ) : (
          <View style={{ margin: 20, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>Nothing in progress yet.</Text>
            <Pressable onPress={() => nav.navigate('Explore')} style={{ marginTop: 14, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 14, backgroundColor: t.accent }}>
              <Text style={{ color: t.accentText, fontFamily: F.semi }}>Find a book</Text>
            </Pressable>
          </View>
        )}

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 4 }}>Continue Writing</Text>
        {project ? (
          <Pressable onPress={() => nav.navigate('Project', { pid: project.id })}
            style={{ marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 18, backgroundColor: project.color }}>
            <Text style={{ color: '#fff', fontSize: 11, fontFamily: F.reg }}>{project.status}</Text>
            <Text style={{ color: '#fff', fontSize: 20, fontFamily: F.semi, marginTop: 6 }}>{project.title}</Text>
            <Text style={{ color: '#fff', fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>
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
