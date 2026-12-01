import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import FormModal from '../components/FormModal';
import { loadApp } from '../lib/settings';
import { Status, Summary, ago, createProject, getDaily, listProjects } from '../lib/studio';
import { F, useTheme } from '../theme';

export const GENRE_OPTIONS = ['Fantasy', 'Romance', 'Sci-Fi', 'Mystery', 'Adventure', 'Horror', 'Drama', 'Other'];

export default function Studio() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Summary[]>([]);
  const [daily, setDaily] = useState(0);
  const [form, setForm] = useState(false);
  const [goal, setGoal] = useState(500);

  useFocusEffect(useCallback(() => {
    listProjects().then(setList);
    getDaily().then(setDaily);
    loadApp().then((a) => setGoal(a.dailyWords));
  }, []));

  const items: CarouselItem[] = list.map((p) => ({
    id: p.id, title: p.title, tag: p.status, rating: `${p.words.toLocaleString()} words`,
    meta: `${p.chapters} chapter${p.chapters === 1 ? '' : 's'} · ${ago(p.updatedAt)}`, color: p.color,
  }));

  const latest = (screen: string) => {
    if (!list.length) {
      Alert.alert('Start a story first', 'Create a story project, then you can add chapters, characters and places.');
      setForm(true);
      return;
    }
    nav.navigate(screen, { pid: list[0].id });
  };

  const tiles: [string, string, () => void][] = [
    ['✎', 'Manuscript', () => latest('Project')],
    ['☆', 'Idea to Story', () => Alert.alert('Coming soon', 'Idea to Story will arrive in a later update.')],
    ['☺', 'Characters', () => latest('Characters')],
    ['⚑', 'World', () => latest('World')],
  ];

  const pct = Math.min(1, daily / goal);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 24 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi }}>Studio</Text>
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>Write, plan and organize your stories.</Text>
        </View>

        {items.length > 0 ? (
          <FocusCarousel items={items} itemWidth={176} itemHeight={236} onPress={(i) => nav.navigate('Project', { pid: i.id })} />
        ) : (
          <View style={{ margin: 20, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>No stories yet.</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 6, textAlign: 'center' }}>Tap "New story project" to begin writing.</Text>
          </View>
        )}

        <View style={{ marginHorizontal: 20, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.reg }}>Today's writing goal</Text>
            <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg }}>{daily} of {goal} words</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 10 }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
          </View>
        </View>

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 18, marginBottom: 10 }}>Build your story</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 }}>
          {tiles.map(([icon, name, go]) => (
            <Pressable key={name} onPress={go} style={{ width: '47.5%', height: 64, borderRadius: 16, backgroundColor: t.card, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: t.accent, fontSize: 16 }}>{icon}</Text>
              </View>
              <Text style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{name}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={() => setForm(true)} style={{ marginHorizontal: 20, marginTop: 20, height: 54, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>New story project</Text>
        </Pressable>
      </ScrollView>

      <FormModal
        visible={form}
        title="New story project"
        saveLabel="Create"
        fields={[
          { key: 'title', label: 'Title', placeholder: 'Untitled story' },
          { key: 'genre', label: 'Genre', options: GENRE_OPTIONS },
          { key: 'status', label: 'Stage', options: ['Idea', 'Outline', 'Draft'] },
        ]}
        onClose={() => setForm(false)}
        onSave={async (v) => {
          setForm(false);
          const p = await createProject(v.title, v.genre, v.status as Status);
          nav.navigate('Project', { pid: p.id });
        }}
      />
    </View>
  );
}
