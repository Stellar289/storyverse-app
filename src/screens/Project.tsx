import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import FormModal from '../components/FormModal';
import { BackIcon, Glyph } from '../components/Icons';
import CoverEditor from '../components/CoverEditor';
import { DEFAULT_STORY_URI } from '../lib/defaultArt';
import { Grad } from '../components/Grad';
import FillImage from '../components/FillImage';
import { LinearGradient } from 'expo-linear-gradient';
import { pickRaw } from '../lib/media';
import { ChapterStatus, Project, Status, deleteProject, loadProject, saveProject, totalWords, uid, wordCount } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';
import { GENRE_OPTIONS } from './Studio';
import { analyzeProject } from '../lib/analyze';
import { loadAi } from '../lib/ai';

type Props = NativeStackScreenProps<RootParams, 'Project'>;

export default function ProjectScreen({ route, navigation }: Props) {
  const { pid, analyze } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [settings, setSettings] = useState(false);
  const [newCh, setNewCh] = useState(false);
  const [editCh, setEditCh] = useState<string | null>(null);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [scan, setScan] = useState<string | null>(null);
  const autoRan = useRef(false);

  const runAnalysis = async (proj: Project) => {
    if (scan) return;
    setScan('Reading your story...');
    try {
      const res = await analyzeProject(proj, await loadAi(), (d, n) => setScan(`Reading chapter ${Math.min(d + 1, n)} of ${n}...`));
      await commit({ ...proj });
      Alert.alert('Story analysis done', `Added ${res.characters} character${res.characters === 1 ? '' : 's'}, ${res.places} place${res.places === 1 ? '' : 's'} and ${res.beats} plot point${res.beats === 1 ? '' : 's'} to this story only.${res.usedAi ? '' : '\n\nThe AI helper was not available, so this was a simple scan. Names may need a check.'}\n\nOpen Characters, World and Plot to review and edit.`);
    } catch (e: any) {
      Alert.alert('Could not analyze', e?.message ?? 'Try again in a moment.');
    }
    setScan(null);
  };
  useEffect(() => { if (analyze && p && !autoRan.current) { autoRan.current = true; runAnalysis(p); } }, [analyze, p]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => { setP(await loadProject(pid)); }, [pid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const words = totalWords(p);
  const pct = Math.min(1, words / Math.max(1, p.goal));
  const commit = async (next: Project) => { setP({ ...next }); await saveProject(next); };

  const statusColor = (s: ChapterStatus) => (s === 'Done' ? t.link : s === 'Writing' ? t.accent : t.muted);
  const ed = editCh ? p.chapters.find((c) => c.id === editCh) : undefined;

  const continueWriting = () => {
    const c = p.chapters.find((x) => x.status === 'Writing') ?? p.chapters[p.chapters.length - 1];
    if (c) navigation.navigate('Editor', { pid, cid: c.id });
    else setNewCh(true);
  };

  const o = p.overview;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* hero: the cover, softly blurred behind the title */}
        <View style={{ paddingTop: insets.top + 12, paddingBottom: 22, overflow: 'hidden' }}>
          <FillImage source={{ uri: p.cover || DEFAULT_STORY_URI }} opacity={0.55} />
          <LinearGradient colors={['rgba(0,0,0,0.3)', t.bg]} locations={[0, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(8,10,24,0.45)', alignItems: 'center', justifyContent: 'center' }}><BackIcon color="#fff" size={20} /></Pressable>
            <Pressable onPress={() => setSettings(true)} style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: 'rgba(8,10,24,0.45)', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontFamily: F.med }}>Settings</Text></Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-end', paddingHorizontal: 20, paddingTop: 18 }}>
            <Pressable onPress={async () => { const u = await pickRaw(); if (u) setCoverSrc(u); }} accessibilityLabel="Change story cover" style={{ elevation: 8, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, borderRadius: 16 }}>
              <Cover title={p.title} color={p.color} url={p.cover || DEFAULT_STORY_URI} w={104} h={148} radius={16} font={14} />
              <View style={{ position: 'absolute', right: 6, bottom: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(8,10,24,0.65)', alignItems: 'center', justifyContent: 'center' }}><Glyph name="image" color="#fff" size={14} /></View>
            </Pressable>
            <View style={{ flex: 1, paddingBottom: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: t.accent }}><Text style={{ color: t.accentText, fontSize: 11, fontFamily: F.semi }}>{p.status}</Text></View>
                <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: t.card2 }}><Text style={{ color: t.link, fontSize: 11, fontFamily: F.med }}>{p.genre}</Text></View>
                {p.published ? <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: t.card2 }}><Text style={{ color: t.link, fontSize: 11, fontFamily: F.med }}>Published</Text></View> : null}
              </View>
              <Text numberOfLines={3} style={{ color: t.text, fontSize: 24, lineHeight: 29, fontFamily: F.semi, marginTop: 10 }}>{p.title}</Text>
              <Text style={{ color: t.muted, fontSize: 12.5, fontFamily: F.reg, marginTop: 4 }}>{p.chapters.length} chapter{p.chapters.length === 1 ? '' : 's'} · started {new Date(p.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</Text>
            </View>
          </View>
        </View>

        {/* progress and the two big actions */}
        <View style={{ marginHorizontal: 20, padding: 16, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ width: 66, height: 66, borderRadius: 33, borderWidth: 6, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', left: -6, top: -6, right: -6, bottom: -6, borderRadius: 36, borderWidth: 6, borderColor: 'transparent', borderTopColor: pct > 0.02 ? t.accent : 'transparent', borderRightColor: pct > 0.25 ? t.accent : 'transparent', borderBottomColor: pct > 0.5 ? t.accent : 'transparent', borderLeftColor: pct > 0.75 ? t.accent : 'transparent', transform: [{ rotate: '-45deg' }] }} />
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>{Math.round(pct * 100)}%</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{words.toLocaleString()} words</Text>
            <Text style={{ color: t.muted, fontSize: 12.5, fontFamily: F.reg }}>of your {p.goal.toLocaleString()} word goal</Text>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: t.border, marginTop: 9 }}><View style={{ width: `${pct * 100}%`, height: 5, borderRadius: 3, backgroundColor: t.accent }} /></View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 12 }}>
          <Pressable onPress={() => navigation.navigate('StoryDetails', { pid })} style={{ flex: 1, borderRadius: 24, padding: 16, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <Glyph name="notes" color={t.accent} size={24} />
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi, marginTop: 10 }}>Story details</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>Blurb, tags, publish</Text>
          </Pressable>
          <Pressable onPress={() => runAnalysis(p)} disabled={!!scan} style={{ flex: 1, borderRadius: 24, overflow: 'hidden' }}>
            <Grad diagonal style={{ flex: 1, padding: 16 }}>
              <Glyph name="idea" color={t.accentText} size={24} />
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi, marginTop: 10 }}>{scan ? 'Reading...' : 'Analyze story'}</Text>
              <Text style={{ color: t.accentText, opacity: 0.85, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{scan ?? 'Fill the workspace'}</Text>
            </Grad>
          </Pressable>
        </View>

        <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi, marginHorizontal: 20, marginTop: 26 }}>Story workspace</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 }}>
          {([
            ['overview', 'Overview', o.premise ? 'Premise set' : 'Add premise', '#6C5CE7', () => navigation.navigate('Plan', { pid, kind: 'overview' })],
            ['characters', 'Characters', `${p.characters.length} people`, '#E17055', () => navigation.navigate('Characters', { pid })],
            ['world', 'World', `${p.places.length} places`, '#00A8A8', () => navigation.navigate('World', { pid })],
            ['plot', 'Plot', `${p.plot.length} beats`, '#0984E3', () => navigation.navigate('Plan', { pid, kind: 'plot' })],
            ['timeline', 'Timeline', `${p.timeline.length} events`, '#D6A21E', () => navigation.navigate('Plan', { pid, kind: 'timeline' })],
            ['research', 'Research', `${p.research.length} links`, '#6AB04C', () => navigation.navigate('Plan', { pid, kind: 'research' })],
            ['notes', 'Notes', `${p.notes.length} notes`, '#E84393', () => navigation.navigate('ProjNotes', { pid })],
            ['saved', 'Saved', `${p.saved.length} kept`, '#636E72', () => navigation.navigate('Plan', { pid, kind: 'saved' })],
          ] as [string, string, string, string, () => void][]).map(([icon, label, n, col, go]) => (
            <Pressable key={label} onPress={go} style={{ width: 128, height: 128, borderRadius: 28, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, padding: 14, justifyContent: 'space-between', overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: -24, top: -24, width: 90, height: 90, borderRadius: 45, backgroundColor: col, opacity: 0.18 }} />
              <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: col, alignItems: 'center', justifyContent: 'center' }}><Glyph name={icon} color="#fff" size={22} /></View>
              <View><Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>{label}</Text><Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{n}</Text></View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 14 }}>
          <Pressable onPress={() => navigation.navigate('Assistant', { pid })} style={{ flex: 1, height: 54, borderRadius: 27, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Glyph name="assistant" color={t.accent} size={20} /><Text style={{ color: t.text, fontFamily: F.med, fontSize: 14 }}>Brainstorm with AI</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('ProjSearch', { pid })} style={{ flex: 1, height: 54, borderRadius: 27, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Glyph name="search" color={t.accent} size={20} /><Text style={{ color: t.text, fontFamily: F.med, fontSize: 14 }}>Search story</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 20, marginTop: 20, marginBottom: 4 }}>
          <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>Chapters</Text>
          <Pressable onPress={() => setNewCh(true)}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>+ New chapter</Text></Pressable>
        </View>
        {p.chapters.map((c, i) => {
          const w = wordCount(c.text);
          return (
            <Pressable key={c.id} onPress={() => navigation.navigate('Editor', { pid, cid: c.id })} onLongPress={() => setEditCh(c.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 24, backgroundColor: t.card, borderWidth: 1.5, borderColor: c.status === 'Writing' ? t.accent : t.border }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.status === 'Done' ? t.accent : t.card2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: c.status === 'Done' ? t.accentText : t.text, fontSize: 15, fontFamily: F.semi }}>{c.status === 'Done' ? '✓' : i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.semi }}>{c.title}</Text>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{w ? `${w.toLocaleString()} words` : 'Not started'}{c.publishAt && c.publishAt > Date.now() ? '  ·  scheduled' : ''}</Text>
              </View>
              <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: t.card2 }}><Text style={{ color: statusColor(c.status), fontSize: 11.5, fontFamily: F.med }}>{c.status}</Text></View>
            </Pressable>
          );
        })}
        <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 10 }}>Press and hold a chapter to rename, change status or delete it.</Text>
      </ScrollView>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 20 }}>
        <Pressable onPress={continueWriting} style={{ height: 58, borderRadius: 29, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', elevation: 6 }}>
          <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>Continue writing</Text>
        </Pressable>
      </View>

      <FormModal
        visible={settings} title="Project settings"
        fields={[
          { key: 'title', label: 'Title' },
          { key: 'genre', label: 'Genre', options: GENRE_OPTIONS },
          { key: 'status', label: 'Stage', options: ['Idea', 'Outline', 'Draft'] },
          { key: 'goal', label: 'Word goal', numeric: true },
        ]}
        initial={{ title: p.title, genre: p.genre, status: p.status, goal: String(p.goal) }}
        onClose={() => setSettings(false)}
        onSave={(v) => {
          setSettings(false);
          commit({ ...p, title: v.title.trim(), genre: v.genre, status: v.status as Status, goal: Math.max(1000, parseInt(v.goal, 10) || p.goal) });
        }}
        onDelete={() => Alert.alert('Delete this story?', 'The whole project will be removed from this phone. This cannot be undone.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: async () => { setSettings(false); await deleteProject(pid); navigation.goBack(); } },
        ])}
      />

      <FormModal
        visible={newCh} title="New chapter" saveLabel="Add"
        fields={[{ key: 'title', label: 'Title', placeholder: `Chapter ${p.chapters.length + 1}` }]}
        onClose={() => setNewCh(false)}
        onSave={async (v) => {
          setNewCh(false);
          const c = { id: uid(), title: v.title.trim(), text: '', status: 'Planned' as ChapterStatus };
          await commit({ ...p, chapters: [...p.chapters, c] });
          navigation.navigate('Editor', { pid, cid: c.id });
        }}
      />

      <FormModal
        visible={!!ed} title="Chapter"
        fields={[{ key: 'title', label: 'Title' }, { key: 'status', label: 'Status', options: ['Planned', 'Writing', 'Done'] }]}
        initial={ed ? { title: ed.title, status: ed.status } : undefined}
        onClose={() => setEditCh(null)}
        onSave={(v) => {
          const id = editCh; setEditCh(null);
          commit({ ...p, chapters: p.chapters.map((c) => (c.id === id ? { ...c, title: v.title.trim(), status: v.status as ChapterStatus } : c)) });
        }}
        onDelete={() => {
          const id = editCh;
          if (p.chapters.length <= 1) { Alert.alert('Keep one chapter', 'A story needs at least one chapter.'); return; }
          Alert.alert('Delete this chapter?', 'Its text will be removed.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => { setEditCh(null); commit({ ...p, chapters: p.chapters.filter((c) => c.id !== id) }); } },
          ]);
        }}
      />
      <CoverEditor source={coverSrc} onCancel={() => setCoverSrc(null)} onSave={async (uri) => { setCoverSrc(null); await commit({ ...p, cover: uri }); }} />
    </View>
  );
}
