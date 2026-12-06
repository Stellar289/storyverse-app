import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import CoverEditor from '../components/CoverEditor';
import { Grad } from '../components/Grad';
import { BackIcon, Glyph } from '../components/Icons';
import { PubStory, findMine, getSession, initBackend, onAuthChange } from '../lib/backend';
import { DEFAULT_STORY_URI } from '../lib/defaultArt';
import { pickRaw } from '../lib/media';
import { publishProject, readiness, withdrawProject } from '../lib/publish';
import { Project, StoryDetails as Details, emptyDetails, loadProject, saveProject } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';
import { GENRE_OPTIONS } from './Studio';

type Props = NativeStackScreenProps<RootParams, 'StoryDetails'>;

const LANGS = ['English', 'Spanish', 'French', 'Portuguese', 'Arabic', 'Hindi', 'Yoruba', 'Igbo', 'Hausa', 'Swahili', 'Other'];
const RATINGS: Details['rating'][] = ['Everyone', 'Teen', 'Mature'];
const RIGHTS = ['All rights reserved', 'Creative Commons (CC BY)', 'Public domain'];

export default function StoryDetails({ route, navigation }: Props) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [tag, setTag] = useState('');
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [signed, setSigned] = useState(false);
  const [live, setLive] = useState<PubStory | null>(null);
  const [busy, setBusy] = useState(false);
  const [vis, setVis] = useState<'public' | 'private'>('public');

  const load = useCallback(async () => {
    await initBackend();
    const proj = await loadProject(pid);
    setP(proj);
    setSigned(!!getSession());
    if (getSession()) { try { setLive(await findMine(pid)); } catch { /* offline */ } }
  }, [pid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => onAuthChange(() => setSigned(!!getSession())), []);

  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  const d: Details = { ...emptyDetails, ...(p.details ?? {}) };
  const save = async (next: Project) => { setP({ ...next }); await saveProject(next); };
  const setD = (patch: Partial<Details>) => save({ ...p, details: { ...d, ...patch } });
  const problems = readiness(p);

  const chip = (label: string, on: boolean, go: () => void) => (
    <Pressable key={label} onPress={go} style={{ paddingVertical: 9, paddingHorizontal: 15, borderRadius: 20, backgroundColor: on ? t.accent : t.card2 }}>
      <Text style={{ color: on ? t.accentText : t.text, fontSize: 13, fontFamily: on ? F.semi : F.reg }}>{label}</Text>
    </Pressable>
  );
  const label = (s: string) => <Text style={{ color: t.link, fontSize: 12, letterSpacing: 1.1, fontFamily: F.semi, marginTop: 22, marginBottom: 10, marginHorizontal: 20 }}>{s.toUpperCase()}</Text>;
  const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 } as const;

  const addTag = () => {
    const v = tag.trim().replace(/^#/, '').toLowerCase().slice(0, 24);
    if (!v || d.tags.includes(v) || d.tags.length >= 12) { setTag(''); return; }
    setD({ tags: [...d.tags, v] }); setTag('');
  };

  const schedule = (cid: string) => {
    const c = p.chapters.find((x) => x.id === cid); if (!c) return;
    const base = new Date(c.publishAt && c.publishAt > Date.now() ? c.publishAt : Date.now() + 3600_000);
    DateTimePickerAndroid.open({
      value: base, mode: 'date', minimumDate: new Date(),
      onChange: (e, date) => {
        if (e.type !== 'set' || !date) return;
        DateTimePickerAndroid.open({
          value: date, mode: 'time', is24Hour: false,
          onChange: (e2, time) => {
            if (e2.type !== 'set' || !time) return;
            const at = new Date(date); at.setHours(time.getHours(), time.getMinutes(), 0, 0);
            save({ ...p, chapters: p.chapters.map((x) => (x.id === cid ? { ...x, publishAt: at.getTime() } : x)) });
          },
        });
      },
    });
  };

  const doPublish = async () => {
    if (problems.length) { Alert.alert('Almost ready', problems.join('\n\n')); return; }
    setBusy(true);
    try {
      const next = await publishProject(p, vis);
      setP(next); setLive(await findMine(pid));
      Alert.alert(live ? 'Story updated' : 'Published', vis === 'public' ? 'Readers can find your story in Community stories now.' : 'Your story is saved privately to your account.');
    } catch (e: any) { Alert.alert('Could not publish', e?.message ?? 'Try again.'); }
    setBusy(false);
  };
  const doWithdraw = () => Alert.alert('Remove from community?', 'Readers will no longer see it. Your story stays on this phone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => {
      if (!live) return;
      setBusy(true);
      try { setP(await withdrawProject(p, live.id)); setLive(null); } catch (e: any) { Alert.alert('Could not remove', e?.message ?? 'Try again.'); }
      setBusy(false);
    } },
  ]);

  const input = { backgroundColor: t.card2, color: t.text, borderRadius: 20, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15, marginHorizontal: 20 } as const;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Story details</Text>
        </View>

        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <Pressable onPress={async () => { const u = await pickRaw(); if (u) setCoverSrc(u); }}>
            <Cover title={p.title} color={p.color} url={p.cover || DEFAULT_STORY_URI} w={150} h={214} radius={18} font={18} />
            <View style={{ position: 'absolute', right: 8, bottom: 8, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(8,10,24,0.72)', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Glyph name="image" color="#fff" size={14} /><Text style={{ color: '#fff', fontSize: 12, fontFamily: F.med }}>Cover</Text>
            </View>
          </Pressable>
        </View>

        {label('Title')}
        <TextInput value={p.title} onChangeText={(v) => setP({ ...p, title: v })} onEndEditing={() => save({ ...p, title: p.title.trim() || 'Untitled story' })} maxLength={120}
          placeholder="Your story title" placeholderTextColor={t.muted} style={{ ...input, height: 54 }} />

        {label('Blurb')}
        <TextInput value={d.blurb} onChangeText={(v) => setP({ ...p, details: { ...d, blurb: v } })} onEndEditing={() => save({ ...p })} multiline maxLength={2000}
          placeholder="Tell readers what your story is about. A hook, a question, a promise."
          placeholderTextColor={t.muted} style={{ ...input, minHeight: 130, paddingTop: 16, textAlignVertical: 'top', lineHeight: 22 }} />
        <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'right', marginHorizontal: 22, marginTop: 6 }}>{d.blurb.length} / 2000</Text>

        {label('Category')}
        <View style={wrap}>{GENRE_OPTIONS.map((g) => chip(g, p.genre === g, () => save({ ...p, genre: g })))}</View>

        {label('Tags')}
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20 }}>
          <TextInput value={tag} onChangeText={setTag} onSubmitEditing={addTag} placeholder="Add a tag, like slowburn" placeholderTextColor={t.muted} autoCapitalize="none"
            style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15 }} />
          <Pressable onPress={addTag} style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.accentText, fontSize: 24, marginTop: -2 }}>+</Text>
          </Pressable>
        </View>
        {d.tags.length > 0 && (
          <View style={{ ...wrap, marginTop: 10 }}>
            {d.tags.map((x) => (
              <Pressable key={x} onPress={() => setD({ tags: d.tags.filter((y) => y !== x) })} style={{ paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18, backgroundColor: t.card2, flexDirection: 'row', gap: 8 }}>
                <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>#{x}</Text><Text style={{ color: t.muted, fontSize: 13 }}>×</Text>
              </Pressable>
            ))}
          </View>
        )}

        {label('Language')}
        <View style={wrap}>{LANGS.map((l) => chip(l, d.language === l, () => setD({ language: l })))}</View>

        {label('Audience rating')}
        <View style={wrap}>{RATINGS.map((r) => chip(r === 'Everyone' ? 'Everyone' : r === 'Teen' ? 'Teen (13+)' : 'Mature (18+)', d.rating === r, () => setD({ rating: r })))}</View>

        {label('Copyright')}
        <View style={wrap}>{RIGHTS.map((r) => chip(r, d.copyright === r, () => setD({ copyright: r })))}</View>

        {label('Story status')}
        <View style={wrap}>{(['Ongoing', 'Completed'] as const).map((s) => chip(s, d.storyStatus === s, () => setD({ storyStatus: s })))}</View>

        {label('Release schedule')}
        <View style={{ marginHorizontal: 20, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, overflow: 'hidden' }}>
          {p.chapters.map((c, i) => {
            const at = c.publishAt && c.publishAt > Date.now() ? c.publishAt : 0;
            return (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: t.text, fontSize: 14, fontFamily: F.med }}>{i + 1}. {c.title}</Text>
                  <Text style={{ color: at ? t.link : t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{at ? `Releases ${new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}` : 'Released as soon as you publish'}</Text>
                </View>
                <Pressable onPress={() => schedule(c.id)} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.card2 }}>
                  <Text style={{ color: t.text, fontSize: 12, fontFamily: F.med }}>{at ? 'Change' : 'Schedule'}</Text>
                </Pressable>
                {at ? <Pressable onPress={() => save({ ...p, chapters: p.chapters.map((x) => (x.id === c.id ? { ...x, publishAt: undefined } : x)) })}><Text style={{ color: t.muted, fontSize: 18 }}>×</Text></Pressable> : null}
              </View>
            );
          })}
        </View>
        <Text style={{ color: t.muted, fontSize: 11.5, lineHeight: 17, fontFamily: F.reg, marginHorizontal: 22, marginTop: 8 }}>Scheduled chapters stay hidden from readers until their time arrives. Publish again after changing a schedule.</Text>

        {label('Share with readers')}
        <View style={{ marginHorizontal: 20, padding: 18, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
          {live || p.published ? (
            <Text style={{ color: t.link, fontSize: 13, fontFamily: F.semi, marginBottom: 10 }}>
              {(live?.visibility ?? p.published?.visibility) === 'public' ? 'Published to Community stories' : 'Saved privately to your account'}
            </Text>
          ) : null}
          {!signed ? (
            <>
              <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg }}>Create a free account to publish your story and let readers find it.</Text>
              <Pressable onPress={() => navigation.navigate('Account')} style={{ height: 52, borderRadius: 26, overflow: 'hidden', marginTop: 14 }}>
                <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Sign in or create account</Text></Grad>
              </Pressable>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {chip('Public', vis === 'public', () => setVis('public'))}
                {chip('Only me', vis === 'private', () => setVis('private'))}
              </View>
              {problems.length > 0 && (
                <View style={{ marginTop: 14, gap: 6 }}>
                  {problems.map((x) => <Text key={x} style={{ color: t.muted, fontSize: 12.5, lineHeight: 18, fontFamily: F.reg }}>• {x}</Text>)}
                </View>
              )}
              <Pressable onPress={doPublish} disabled={busy} style={{ height: 54, borderRadius: 27, overflow: 'hidden', marginTop: 16, opacity: problems.length ? 0.55 : 1 }}>
                <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  {busy ? <ActivityIndicator color={t.accentText} /> : <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>{live ? 'Update published story' : 'Publish story'}</Text>}
                </Grad>
              </Pressable>
              {live ? (
                <Pressable onPress={doWithdraw} style={{ alignItems: 'center', marginTop: 14 }}>
                  <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.med }}>Remove from community</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
      <CoverEditor source={coverSrc} onCancel={() => setCoverSrc(null)} onSave={async (uri) => { setCoverSrc(null); await save({ ...p, cover: uri }); }} />
    </View>
  );
}
