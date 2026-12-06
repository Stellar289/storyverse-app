import FillImage from '../components/FillImage';
import { DEFAULT_STORY_URI } from '../lib/defaultArt';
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
import { BulbIcon, ChatSparkIcon, DownloadIcon, GlobeIcon, NibIcon, PeopleIcon, PlusIcon, RouteIcon, SearchIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import { LinearGradient } from 'expo-linear-gradient';
import { ART } from '../lib/art.generated';
import { F, useTheme } from '../theme';

export const GENRE_OPTIONS = ['Fantasy', 'Romance', 'Sci-Fi', 'Mystery', 'Adventure', 'Horror', 'Drama', 'Humor', 'Historical', 'Poetry', 'Other'];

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
      Alert.alert('Story imported', 'Want Sxiri to read it and fill in Characters, World and Plot? Your text is sent to a free AI service for this. It only uses this story.', [
        { text: 'Not now', onPress: () => nav.navigate('Project', { pid: p.id }) },
        { text: 'Yes, analyze', onPress: () => nav.navigate('Project', { pid: p.id, analyze: true }) },
      ]);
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
    meta: `${p.chapters} chapter${p.chapters === 1 ? '' : 's'} · ${ago(p.updatedAt)}`, color: p.color, image: p.cover || DEFAULT_STORY_URI,
    progress: Math.min(1, p.words / Math.max(1, p.goal)),
  }));

  const latest = (screen: string, extra: object = {}) => {
    if (!list.length) { setForm(true); return; }
    nav.navigate(screen, { pid: list[0].id, ...extra });
  };

  const total = list.reduce((n, p) => n + p.words, 0);
  const pct = Math.min(1, daily / Math.max(1, goal));
  type Tool = { art: string; Icon: (p: { color: string; size?: number }) => React.ReactElement; name: string; sub: string; color: string; go: () => void };
  const tools: Tool[] = [
    { art: 'studio-manuscript', Icon: NibIcon, name: 'Manuscript', sub: 'Write chapters and scenes', color: '#B4452F', go: () => latest('Project') },
    { art: 'studio-idea', Icon: BulbIcon, name: 'Idea to Story', sub: 'Turn a spark into a plan', color: '#6B3A82', go: () => nav.navigate('IdeaToStory') },
    { art: 'studio-characters', Icon: PeopleIcon, name: 'Characters', sub: 'Full profiles', color: '#2E5AA8', go: () => latest('Characters') },
    { art: 'studio-world', Icon: GlobeIcon, name: 'World', sub: 'Places, rules, magic', color: '#1F6F6B', go: () => latest('World') },
    { art: 'studio-plot', Icon: RouteIcon, name: 'Plot', sub: 'Structure and turning points', color: '#A8742E', go: () => latest('Plan', { kind: 'plot' }) },
    { art: 'studio-assistant', Icon: ChatSparkIcon, name: 'Assistant', sub: 'Brainstorm with your story', color: '#8A2F4B', go: () => latest('Assistant') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi }}>Studio</Text>
            <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 2 }}>Your private story workshop.</Text>
          </View>
          {list.length > 0 && (
            <Pressable onPress={() => latest('ProjSearch')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
              <SearchIcon color={t.text} size={20} />
            </Pressable>
          )}
        </View>

        {/* Today */}
        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 18 }}>
          <View style={{ flex: 1.25, padding: 14, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
            <Ring progress={pct} color={t.accent} grad={t.grad} track={t.border}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{daily}</Text>
              <Text style={{ color: t.muted, fontSize: 9, fontFamily: F.reg }}>today</Text>
            </Ring>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 14, fontFamily: F.semi }}>{pct >= 1 ? 'Goal reached' : 'Daily goal'}</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{pct >= 1 ? 'Beautiful work.' : `${Math.max(0, goal - daily)} to go`}</Text>
            </View>
          </View>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ flex: 1, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{list.length}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>stor{list.length === 1 ? 'y' : 'ies'}</Text>
            </View>
            <View style={{ flex: 1, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
              <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{total.toLocaleString()}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>words in all</Text>
            </View>
          </View>
        </View>

        {/* Projects, in the carousel */}
        <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Your stories</Text>
        {items.length > 0 ? (
          <FocusCarousel items={items} itemWidth={176} itemHeight={236} onPress={(i) => nav.navigate('Project', { pid: i.id })} />
        ) : (
          <Pressable onPress={() => setForm(true)} style={{ margin: 20, padding: 26, borderRadius: 24, backgroundColor: t.card2, alignItems: 'center', overflow: 'hidden' }}>
            {ART['hero-studio'] ? <FillImage source={ART['hero-studio']} opacity={0.45} /> : null}
            <View style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: t.accent, opacity: 0.12, right: -60, top: -90 }} />
            <NibIcon color={t.text} size={38} />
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
        {(() => {
          const [big, ...rest] = tools;
          const BigIcon = big.Icon;
          return (
            <View style={{ paddingHorizontal: 20, marginTop: 12, gap: 10 }}>
              <Pressable onPress={big.go} style={{ height: 150, borderRadius: 30, overflow: 'hidden', backgroundColor: big.color, justifyContent: 'flex-end' }}>
                {ART[big.art] ? <FillImage source={ART[big.art]} /> : null}
                <LinearGradient colors={['transparent', 'rgba(6,6,18,0.85)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }} />
                <View style={{ position: 'absolute', left: 14, top: 14, width: 40, height: 40, borderRadius: 14, backgroundColor: 'rgba(8,10,24,0.55)', alignItems: 'center', justifyContent: 'center' }}>
                  <BigIcon color="#fff" size={22} />
                </View>
                <View style={{ padding: 16 }}>
                  <Text style={{ color: '#fff', fontSize: 20, fontFamily: F.semi }}>{big.name}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontFamily: F.reg }}>{big.sub}</Text>
                </View>
              </Pressable>
              {rest.map(({ art, Icon, name, sub, color, go }) => (
                <Pressable key={name} onPress={go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, paddingRight: 16, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
                  <View style={{ width: 74, height: 74, borderRadius: 20, overflow: 'hidden', backgroundColor: color }}>
                    {ART[art] ? <FillImage source={ART[art]} /> : null}
                    <View style={{ position: 'absolute', left: 6, top: 6, width: 26, height: 26, borderRadius: 9, backgroundColor: 'rgba(8,10,24,0.55)', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon color="#fff" size={15} />
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>{name}</Text>
                    <Text numberOfLines={2} style={{ color: t.muted, fontSize: 12.5, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text>
                  </View>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: t.text, fontSize: 18, marginTop: -2 }}>›</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          );
        })()}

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

      <Pressable onPress={() => setForm(true)} style={{ position: 'absolute', right: 20, bottom: 104, height: 52, paddingHorizontal: 24, borderRadius: 28, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <PlusIcon color={t.accentText} size={20} />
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
