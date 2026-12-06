import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Post, addPost, deletePost, getSession, initBackend, joinCommunity, myCommunityIds, posts as loadPosts, report } from '../lib/backend';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Community'>;

const ago = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

export default function CommunityScreen({ route, navigation }: Props) {
  const { id, name } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Post[] | null>(null);
  const [joined, setJoined] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const me = getSession()?.userId;

  const load = useCallback(async () => {
    try { await initBackend(); setList(await loadPosts(id)); setJoined((await myCommunityIds()).includes(id)); setErr(''); }
    catch (e: any) { setErr(e?.message ?? 'Could not load.'); setList([]); }
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const guard = async (fn: () => Promise<void>) => { try { await fn(); } catch (e: any) { Alert.alert('Could not do that', e?.message ?? 'Try again.'); } };
  const send = () => guard(async () => { const v = text.trim(); if (!v) return; await addPost(id, v); setText(''); await load(); });
  const flag = (pid: string) => Alert.alert('Report this post?', 'Pick a reason.', [
    { text: 'Cancel', style: 'cancel' },
    ...['Spam', 'Harassment or hate', 'Sexual or violent content'].map((r) => ({ text: r, onPress: () => guard(async () => { await report('post', pid, r); Alert.alert('Thank you', 'Your report was sent.'); }) })),
  ]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <Text numberOfLines={1} style={{ color: t.text, fontSize: 22, fontFamily: F.semi, flex: 1 }}>{name}</Text>
        <Pressable onPress={() => guard(async () => { if (!me) { navigation.navigate('Account'); return; } await joinCommunity(id, !joined); setJoined(!joined); })}
          style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 18, backgroundColor: joined ? t.card2 : t.accent }}>
          <Text style={{ color: joined ? t.text : t.accentText, fontSize: 13, fontFamily: F.semi }}>{joined ? 'Joined' : 'Join'}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 20 }}>
        {list === null && <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
        {err ? <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg }}>{err}</Text> : null}
        {list && !err && list.length === 0 && <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, textAlign: 'center', marginTop: 40 }}>No posts yet. Say hello.</Text>}
        {list?.map((p) => (
          <View key={p.id} style={{ marginBottom: 12, padding: 16, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.link, fontSize: 13, fontFamily: F.semi }}>@{p.profiles?.username ?? 'writer'} <Text style={{ color: t.muted, fontFamily: F.reg }}>· {ago(p.created_at)}</Text></Text>
              {p.author_id === me
                ? <Pressable onPress={() => guard(async () => { await deletePost(p.id); await load(); })}><Text style={{ color: t.muted, fontSize: 12 }}>Delete</Text></Pressable>
                : <Pressable onPress={() => flag(p.id)}><Text style={{ color: t.muted, fontSize: 12 }}>Report</Text></Pressable>}
            </View>
            <Text style={{ color: t.text, fontSize: 14.5, lineHeight: 21, fontFamily: F.reg, marginTop: 6 }}>{p.body}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingBottom: insets.bottom + 12, paddingTop: 6 }}>
        <TextInput value={text} onChangeText={setText} editable={joined} multiline maxLength={2000} placeholder={joined ? 'Share something with the community' : me ? 'Join to post' : 'Sign in and join to post'} placeholderTextColor={t.muted}
          style={{ flex: 1, maxHeight: 110, minHeight: 48, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, color: t.text, paddingHorizontal: 18, paddingVertical: 12, fontFamily: F.reg, fontSize: 15 }} />
        <Pressable onPress={send} disabled={!joined || !text.trim()} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: joined && text.trim() ? 1 : 0.4 }}>
          <Text style={{ color: t.accentText, fontSize: 18 }}>↑</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
