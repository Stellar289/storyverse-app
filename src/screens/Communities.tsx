import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Community, communities, createCommunity, getSession, initBackend, isConfigured, joinCommunity, myCommunityIds } from '../lib/backend';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';
import { GENRE_OPTIONS } from './Studio';
import { colorFor } from './Stories';

type Props = NativeStackScreenProps<RootParams, 'Communities'>;

export default function Communities({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Community[] | null>(null);
  const [mine, setMine] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(false);
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [topic, setTopic] = useState('General');

  const load = useCallback(async () => {
    setBusy(true); setErr('');
    try {
      await initBackend();
      if (!isConfigured()) { setList([]); setErr('The server is not connected yet. Open Account to set it up.'); }
      else { setList(await communities(q)); setMine(await myCommunityIds()); }
    } catch (e: any) { setErr(e?.message ?? 'Could not load communities.'); setList([]); }
    setBusy(false);
  }, [q]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    if (name.trim().length < 3) { Alert.alert('Name too short', 'Use at least 3 characters.'); return; }
    try {
      const id = await createCommunity(name, about, topic);
      setForm(false); setName(''); setAbout('');
      navigation.navigate('Community', { id, name: name.trim() });
    } catch (e: any) { Alert.alert('Could not create', e?.message ?? 'Try again.'); }
  };
  const toggle = async (c: Community) => {
    try { const on = !mine.includes(c.id); await joinCommunity(c.id, on); setMine(on ? [...mine, c.id] : mine.filter((x) => x !== c.id)); }
    catch (e: any) { Alert.alert('Could not do that', e?.message ?? 'Try again.'); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={t.accent} />} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 120 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi }}>Communities</Text>
        </View>
        <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginHorizontal: 20, marginTop: 6 }}>Meet writers and readers who love what you love.</Text>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={load} returnKeyType="search" placeholder="Search communities" placeholderTextColor={t.muted}
          style={{ marginHorizontal: 20, marginTop: 14, height: 48, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, color: t.text, paddingHorizontal: 20, fontFamily: F.reg, fontSize: 14.5 }} />
        {list === null && <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
        {err ? (
          <View style={{ margin: 20, padding: 18, borderRadius: 22, backgroundColor: t.card }}>
            <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, fontFamily: F.reg }}>{err}</Text>
            {!isConfigured() && <Pressable onPress={() => navigation.navigate('Account')}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.semi, marginTop: 10 }}>Open Account</Text></Pressable>}
          </View>
        ) : null}
        {list && !err && list.length === 0 && <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, textAlign: 'center', marginTop: 40 }}>No communities yet. Start the first one.</Text>}
        {list?.map((c) => {
          const joined = mine.includes(c.id);
          return (
            <Pressable key={c.id} onPress={() => navigation.navigate('Community', { id: c.id, name: c.name })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, marginTop: 12, padding: 14, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
              <View style={{ width: 54, height: 54, borderRadius: 20, backgroundColor: colorFor(c.id), alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 22, fontFamily: F.semi }}>{c.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>{c.name}</Text>
                <Text numberOfLines={2} style={{ color: t.muted, fontSize: 12.5, lineHeight: 17, fontFamily: F.reg, marginTop: 2 }}>{c.about || c.topic}</Text>
                <Text style={{ color: t.link, fontSize: 11.5, fontFamily: F.med, marginTop: 4 }}>{c.topic} · {c.community_members?.[0]?.count ?? 0} members</Text>
              </View>
              <Pressable onPress={() => toggle(c)} style={{ paddingVertical: 9, paddingHorizontal: 15, borderRadius: 18, backgroundColor: joined ? t.card2 : t.accent }}>
                <Text style={{ color: joined ? t.text : t.accentText, fontSize: 12.5, fontFamily: F.semi }}>{joined ? 'Joined' : 'Join'}</Text>
              </Pressable>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable onPress={() => (getSession() ? setForm(true) : navigation.navigate('Account'))} style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, height: 54, paddingHorizontal: 24, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>+ New community</Text>
      </Pressable>

      <Modal visible={form} transparent animationType="slide" onRequestClose={() => setForm(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setForm(false)} />
        <View style={{ margin: 10, padding: 20, borderRadius: 32, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
          <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>Start a community</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={t.muted} maxLength={40} style={{ marginTop: 14, height: 50, borderRadius: 25, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15 }} />
          <TextInput value={about} onChangeText={setAbout} placeholder="What is it about?" placeholderTextColor={t.muted} multiline maxLength={500} style={{ marginTop: 10, minHeight: 80, borderRadius: 22, backgroundColor: t.card2, color: t.text, padding: 16, fontFamily: F.reg, fontSize: 15, textAlignVertical: 'top' }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
            {['General', ...GENRE_OPTIONS].map((g) => (
              <Pressable key={g} onPress={() => setTopic(g)} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, backgroundColor: topic === g ? t.accent : t.card2 }}>
                <Text style={{ color: topic === g ? t.accentText : t.text, fontSize: 13, fontFamily: topic === g ? F.semi : F.reg }}>{g}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={create} style={{ marginTop: 16, height: 52, borderRadius: 26, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Create</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}
