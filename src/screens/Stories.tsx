import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import { BackIcon } from '../components/Icons';
import { PubStory, feed, getSession, initBackend, isConfigured } from '../lib/backend';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';
import { GENRE_OPTIONS } from './Studio';

type Props = NativeStackScreenProps<RootParams, 'Stories'>;

export const colorFor = (s: string) => {
  let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ['#2E5AA8', '#6B3A82', '#1F6F6B', '#B4452F', '#8A2F4B', '#3A7D44'][h % 6];
};

export default function Stories({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<PubStory[] | null>(null);
  const [err, setErr] = useState('');
  const [genre, setGenre] = useState('All');
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setErr('');
    try {
      await initBackend();
      if (!isConfigured()) { setList([]); setErr('The server is not connected yet. Open Account to set it up.'); }
      else setList(await feed({ genre, q, mine }));
    } catch (e: any) { setErr(e?.message ?? 'Could not load stories.'); setList([]); }
    setBusy(false);
  }, [genre, q, mine]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { const h = setTimeout(load, 350); return () => clearTimeout(h); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={t.accent} />} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 60 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi, flex: 1 }}>Community stories</Text>
          <Pressable onPress={() => navigation.navigate('Communities')} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: t.card2, justifyContent: 'center' }}>
            <Text style={{ color: t.text, fontSize: 12.5, fontFamily: F.med }}>Communities</Text>
          </Pressable>
        </View>
        <TextInput value={q} onChangeText={setQ} placeholder="Search stories by title" placeholderTextColor={t.muted}
          style={{ marginHorizontal: 20, marginTop: 16, height: 48, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, color: t.text, paddingHorizontal: 20, fontFamily: F.reg, fontSize: 14.5 }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 12 }}>
          {getSession() && (
            <Pressable onPress={() => setMine(!mine)} style={{ paddingVertical: 8, paddingHorizontal: 15, borderRadius: 18, backgroundColor: mine ? t.accent : t.card2 }}>
              <Text style={{ color: mine ? t.accentText : t.text, fontSize: 13, fontFamily: mine ? F.semi : F.reg }}>My published</Text>
            </Pressable>
          )}
          {['All', ...GENRE_OPTIONS].map((g) => (
            <Pressable key={g} onPress={() => setGenre(g)} style={{ paddingVertical: 8, paddingHorizontal: 15, borderRadius: 18, backgroundColor: genre === g ? t.accent : t.card2 }}>
              <Text style={{ color: genre === g ? t.accentText : t.text, fontSize: 13, fontFamily: genre === g ? F.semi : F.reg }}>{g}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {list === null && <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
        {err ? (
          <View style={{ margin: 20, padding: 18, borderRadius: 22, backgroundColor: t.card }}>
            <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, fontFamily: F.reg }}>{err}</Text>
            {!isConfigured() && <Pressable onPress={() => navigation.navigate('Account')}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.semi, marginTop: 10 }}>Open Account</Text></Pressable>}
          </View>
        ) : null}
        {list && !err && list.length === 0 && (
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>
            {mine ? 'You have not published anything yet. Open a story in the Studio, then choose Story details.' : 'No stories here yet. Be the first to publish one from the Studio.'}
          </Text>
        )}
        {list?.map((s) => (
          <Pressable key={s.id} onPress={() => navigation.navigate('PublishedStory', { id: s.id })}
            style={{ flexDirection: 'row', gap: 14, marginHorizontal: 20, marginTop: 14, padding: 12, borderRadius: 26, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <Cover title={s.title} author={s.profiles?.username} color={colorFor(s.id)} url={s.cover ?? undefined} w={88} h={128} radius={16} font={12} />
            <View style={{ flex: 1, paddingVertical: 4 }}>
              <Text numberOfLines={2} style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>{s.title}</Text>
              <Text style={{ color: t.muted, fontSize: 12.5, fontFamily: F.reg, marginTop: 3 }}>by @{s.profiles?.username ?? 'writer'}{s.visibility === 'private' ? '  ·  Only you' : ''}</Text>
              <Text numberOfLines={3} style={{ color: t.muted, fontSize: 12.5, lineHeight: 18, fontFamily: F.reg, marginTop: 8 }}>{s.blurb || 'No blurb yet.'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 8 }}>
                {[s.genre, s.status, `♥ ${s.story_likes?.[0]?.count ?? 0}`].map((x) => (
                  <View key={x} style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10, backgroundColor: t.card2 }}><Text style={{ color: t.link, fontSize: 11, fontFamily: F.med }}>{x}</Text></View>
                ))}
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
