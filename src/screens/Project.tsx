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
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 120 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Pressable onPress={() => setSettings(true)}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>Project settings</Text></Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-end', paddingHorizontal: 20, paddingTop: 20 }}>
          <Pressable onPress={async () => { const u = await pickRaw(); if (u) setCoverSrc(u); }} accessibilityLabel="Change story cover">
            <Cover title={p.title} color={p.color} url={p.cover || DEFAULT_STORY_URI} w={96} h={136} radius={14} font={14} />
            <View style={{ position: 'absolute', right: 6, bottom: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(8,10,24,0.65)', alignItems: 'center', justifyContent: 'center' }}><Glyph name="image" color="#fff" size={15} /></View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <View style={{ alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10, backgroundColor: t.card2 }}>
              <Text style={{ color: t.link, fontSize: 11, fontFamily: F.reg }}>{p.status}</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi, marginTop: 10 }}>{p.title}</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4 }}>{p.genre} · Started {new Date(p.createdAt).toLocaleDateString(undefined, { month: 'long' })}</Text>
          </View>
        </View>

        <View style={{ margin: 20, marginBottom: 0, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 14, fontFamily: F.reg }}>{words.toLocaleString()} words</Text>
            <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg }}>Goal {p.goal.toLocaleString()}</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 10 }}>
            <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
          </View>
        </View>

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 20 }}>Story workspace</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20, marginTop: 10 }}>
          {([
            ['overview', 'Overview', o.premise ? 'Set' : 'Add', () => navigation.navigate('Plan', { pid, kind: 'overview' })],
            ['characters', 'Characters', String(p.characters.length), () => navigation.navigate('Characters', { pid })],
            ['world', 'World', String(p.places.length), () => navigation.navigate('World', { pid })],
            ['plot', 'Plot', String(p.plot.length), () => navigation.navigate('Plan', { pid, kind: 'plot' })],
            ['timeline', 'Timeline', String(p.timeline.length), () => navigation.navigate('Plan', { pid, kind: 'timeline' })],
            ['research', 'Research', String(p.research.length), () => navigation.navigate('Plan', { pid, kind: 'research' })],
            ['notes', 'Notes', String(p.notes.length), () => navigation.navigate('ProjNotes', { pid })],
            ['saved', 'Saved', String(p.saved.length), () => navigation.navigate('Plan', { pid, kind: 'saved' })],
          ] as [string, string, string, () => void][]).map(([icon, label, n, go]) => (
            <Pressable key={label} onPress={go} style={{ width: '23%', flexGrow: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, backgroundColor: t.card }}>
              <Glyph name={icon} color={t.accent} size={24} />
              <Text style={{ color: t.text, fontSize: 12, fontFamily: F.med, marginTop: 6 }}>{label}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => runAnalysis(p)} disabled={!!scan} style={{ marginHorizontal: 20, marginTop: 10, height: 52, borderRadius: 18, overflow: 'hidden' }}>
          <Grad diagonal={false} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Glyph name="idea" color={t.accentText} size={20} />
            <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 14 }}>{scan ?? 'Analyze story: fill Characters, World and Plot'}</Text>
          </Grad>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 10 }}>
          <Pressable onPress={() => navigation.navigate('Assistant', { pid })} style={{ flex: 1, height: 52, borderRadius: 18, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Glyph name="assistant" color={t.accent} size={20} /><Text style={{ color: t.text, fontFamily: F.med, fontSize: 14 }}>Story Assistant</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('ProjSearch', { pid })} style={{ flex: 1, height: 52, borderRadius: 18, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Glyph name="search" color={t.accent} size={20} /><Text style={{ color: t.text, fontFamily: F.med, fontSize: 14 }}>Search story</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 20, marginTop: 20, marginBottom: 4 }}>
          <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>Chapters</Text>
          <Pressable onPress={() => setNewCh(true)}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>+ New chapter</Text></Pressable>
        </View>
        {p.chapters.map((c, i) => {
          const w = wordCount(c.text);
          return (
            <Pressable key={c.id} onPress={() => navigation.navigate('Editor', { pid, cid: c.id })} onLongPress={() => setEditCh(c.id)}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.border, backgroundColor: c.status === 'Writing' ? t.card : 'transparent' }}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: c.status === 'Writing' ? F.semi : F.reg }}>{i + 1}. {c.title}</Text>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{w ? `${w.toLocaleString()} words` : 'Not started'}</Text>
              </View>
              <Text style={{ color: statusColor(c.status), fontSize: 12, fontFamily: F.reg }}>{c.status}</Text>
            </Pressable>
          );
        })}
        <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 10 }}>Press and hold a chapter to rename, change status or delete it.</Text>
      </ScrollView>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 20 }}>
        <Pressable onPress={continueWriting} style={{ height: 54, borderRadius: 16, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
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
