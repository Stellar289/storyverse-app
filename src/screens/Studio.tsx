import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import FormModal from '../components/FormModal';
import Ring from '../components/Ring';
import { loadApp } from '../lib/settings';
import { Status, Summary, ago, createProject, getDaily, importProject, listProjects } from '../lib/studio';
import { DownloadIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import { ART } from '../lib/art.generated';
import { F, useTheme } from '../theme';

export const GENRE_OPTIONS = ['Fantasy', 'Romance', 'Sci-Fi', 'Mystery', 'Adventure', 'Horror', 'Drama', 'Other'];

export default function Studio() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Summary[]>([]);
  const [daily, setDaily] = useState(0);
  const [form, setForm] = useState(false);
  const [importing, setImporting] = useState(false);
  const importStory = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      setImporting(true);
      const p = await importProject(res.assets[0].uri, res.assets[0].name);
      nav.navigate('Project', { pid: p.id });
    } catch (e: any) {
      Alert.alert('Could not import', e?.message ?? 'Something went wrong.');
    } finally {
      setImporting(false);
    }
  };
  const [goal, setGoal] = useState(500);

  useFocusEffect(useCallback(() => {
    listProjects().then(setList);
    getDaily().then(setDaily);
    loadApp().then((a) => setGoal(a.dailyWords));
  }, []));

  const items: CarouselItem[] = list.map((p) => ({
    id: p.id, title: p.title, tag: p.status, rating: `${p.words.toLocaleString()} words`,
    meta: `${p.chapters} chapter${p.chapters === 1 ? '' : 's'} · ${ago(p.updatedAt)}`, color: p.color,
    progress: Math.min(1, p.words / Math.max(1, p.goal)),
  }));

  const latest = (screen: string, extra: object = {}) => {
    if (!list.length) { setForm(true); return; }
    nav.navigate(screen, { pid: list[0].id, ...extra });
  };

  const total = list.reduce((n, p) => n + p.words, 0);
  const pct = Math.min(1, daily / Math.max(1, goal));
  const tools: [string, string, string, string, () => void][] = [
    ['✎', 'Manuscript', 'Write chapters and scenes', '#B4452F', () => latest('Project')],
    ['☆', 'Idea to Story', 'Turn a spark into a plan', '#6B3A82', () => nav.navigate('IdeaToStory')],
    ['☺', 'Characters', 'Full profiles', '#2E5AA8', () => latest('Characters')],
    ['⚑', 'World', 'Places, rules, magic', '#1F6F6B', () => latest('World')],
    ['⌁', 'Plot', 'Structure and turning points', '#A8742E', () => latest('Plan', { kind: 'plot' })],
    ['✦', 'Assistant', 'Project-only helper', '#8A2F4B', () => latest('Assistant')],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi }}>Studio</Text>
            <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 2 }}>Your private story workshop.</Text>
          </View>
          {list.length > 0 && (
            <Pressable onPress={() => latest('ProjSearch')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.text, fontSize: 18 }}>⌕</Text>
            </Pressable>
          )}
        </View>

        {/* Today */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: 20, marginTop: 18, padding: 16, borderRadius: 24, backgroundColor: t.card, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: t.accent, opacity: 0.08, right: -50, top: -70 }} />
          <Ring progress={pct} color={t.accent} grad={t.grad} track={t.border}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{daily}</Text>
            <Text style={{ color: t.muted, fontSize: 10, fontFamily: F.reg }}>words</Text>
          </Ring>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>{pct >= 1 ? 'Goal reached today' : "Today's writing"}</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 3 }}>
              {pct >= 1 ? 'Beautiful work.' : `${Math.max(0, goal - daily)} more words to reach ${goal}`}
            </Text>
            <Text style={{ color: t.link, fontSize: 12, fontFamily: F.med, marginTop: 8 }}>{list.length} stor{list.length === 1 ? 'y' : 'ies'} · {total.toLocaleString()} words in all</Text>
          </View>
        </View>

        {/* Projects, in the carousel */}
        <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Your stories</Text>
        {items.length > 0 ? (
          <FocusCarousel items={items} itemWidth={176} itemHeight={236} onPress={(i) => nav.navigate('Project', { pid: i.id })} />
        ) : (
          <Pressable onPress={() => setForm(true)} style={{ margin: 20, padding: 26, borderRadius: 24, backgroundColor: t.card2, alignItems: 'center', overflow: 'hidden' }}>
            {ART['hero-studio'] ? <Image source={ART['hero-studio']} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.45 }} /> : null}
            <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: t.accent, opacity: 0.12, right: -60, top: -90 }} />
            <Text style={{ fontSize: 34 }}>✍</Text>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.serifMed, marginTop: 8 }}>Your first story starts here</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 6, textAlign: 'center' }}>Everything about a story stays inside its own workspace.</Text>
          </Pressable>
        )}

        <Pressable onPress={importStory} disabled={importing} style={{ marginHorizontal: 20, marginBottom: 18, borderRadius: 22, overflow: 'hidden' }}>
          <Grad style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
            <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
              {importing ? <ActivityIndicator color={t.accentText} /> : <DownloadIcon color={t.accentText} size={24} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>Import a story you already have</Text>
              <Text style={{ color: t.accentText, opacity: 0.85, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>Word, TXT, EPUB, Markdown and more. Keep writing with characters, world, plot and the assistant.</Text>
            </View>
          </Grad>
        </Pressable>

        {/* Tools */}
        <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi, marginHorizontal: 20, marginTop: items.length ? 0 : 6 }}>Build your story</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, marginTop: 12 }}>
          {tools.map(([icon, name, sub, color, go]) => (
            <Pressable key={name} onPress={go} style={{ width: '47.5%', borderRadius: 20, backgroundColor: t.card, padding: 14, overflow: 'hidden' }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 19 }}>{icon}</Text>
              </View>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi, marginTop: 10 }}>{name}</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text>
            </Pressable>
          ))}
        </View>

        {/* All stories list */}
        {list.length > 0 && (
          <>
            <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi, marginHorizontal: 20, marginTop: 26 }}>All projects</Text>
            {list.map((p) => (
              <Pressable key={p.id} onPress={() => nav.navigate('Project', { pid: p.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 20, backgroundColor: t.card }}>
                <View style={{ width: 8, alignSelf: 'stretch', borderRadius: 4, backgroundColor: p.color }} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{p.title}</Text>
                  <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{p.genre} · {p.status} · {p.words.toLocaleString()} words · {ago(p.updatedAt)}</Text>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: t.border, marginTop: 8 }}>
                    <View style={{ width: `${Math.min(100, (p.words / Math.max(1, p.goal)) * 100)}%`, height: 4, borderRadius: 2, backgroundColor: t.accent }} />
                  </View>
                </View>
                <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>

      <Pressable onPress={() => setForm(true)} style={{ position: 'absolute', right: 20, bottom: 24, height: 56, paddingHorizontal: 24, borderRadius: 28, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <Text style={{ color: t.accentText, fontSize: 20 }}>+</Text>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>New story</Text>
      </Pressable>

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
