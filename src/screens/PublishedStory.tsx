import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Cover from '../components/Cover';
import { Grad } from '../components/Grad';
import { BackIcon } from '../components/Icons';
import {
  Comment, PubChapter, PubStory, addComment, comments as loadComments, deleteComment, getSession, getStory, initBackend, likeCount, report, setLike, storyChapters,
} from '../lib/backend';
import { makeBook } from '../lib/importer';
import { addBook, loadBooks } from '../lib/store';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';
import { colorFor } from './Stories';

type Props = NativeStackScreenProps<RootParams, 'PublishedStory'>;

export default function PublishedStory({ route, navigation }: Props) {
  const { id } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [s, setS] = useState<PubStory | null>(null);
  const [chs, setChs] = useState<PubChapter[]>([]);
  const [likes, setLikes] = useState({ count: 0, mine: false });
  const [cm, setCm] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [more, setMore] = useState(false);

  const load = useCallback(async () => {
    try {
      await initBackend();
      const [st, c, l, k] = await Promise.all([getStory(id), storyChapters(id), likeCount(id), loadComments(id)]);
      setS(st); setChs(c); setLikes(l); setCm(k); setErr(st ? '' : 'This story is no longer available.');
    } catch (e: any) { setErr(e?.message ?? 'Could not load this story.'); }
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const guard = async (fn: () => Promise<void>) => { try { await fn(); } catch (e: any) { Alert.alert('Could not do that', e?.message ?? 'Try again.'); } };

  const read = () => guard(async () => {
    if (!s) return;
    setBusy(true);
    try {
      const sid = `sx${s.id}`;
      const have = (await loadBooks()).find((b) => b.sourceId === sid);
      if (have) { navigation.navigate('BookInfo', { id: have.id }); return; }
      const full = await storyChapters(s.id, true);
      if (!full.length) throw new Error('This story has no released chapters yet.');
      const book = makeBook({
        title: s.title, author: s.profiles?.username ? `@${s.profiles.username}` : 'Sxiri writer',
        chapters: full.map((c) => ({ title: c.title, paras: c.body.split(/\n+/).map((x) => x.trim()).filter(Boolean) })),
      } as any);
      book.sourceId = sid; book.synopsis = s.blurb; book.category = 'Novel';
      if (s.cover) book.coverUrl = s.cover;
      await addBook(book, (full.map((c) => ({ title: c.title, paras: c.body.split(/\n+/).map((x) => x.trim()).filter(Boolean) }))));
      navigation.navigate('BookInfo', { id: book.id });
    } finally { setBusy(false); }
  });

  const like = () => guard(async () => { const on = !likes.mine; await setLike(id, on); setLikes({ count: likes.count + (on ? 1 : -1), mine: on }); });
  const send = () => guard(async () => { const v = text.trim(); if (!v) return; await addComment(id, v); setText(''); setCm(await loadComments(id)); });
  const flag = (type: 'story' | 'comment', target: string) => Alert.alert('Report this?', 'Tell us what is wrong and we will take a look.', [
    { text: 'Cancel', style: 'cancel' },
    ...['Spam', 'Harassment or hate', 'Sexual or violent content', 'Copied work'].map((r) => ({ text: r, onPress: () => guard(async () => { await report(type, target, r); Alert.alert('Thank you', 'Your report was sent.'); }) })),
  ]);

  const me = getSession()?.userId;
  if (!s) return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14, paddingHorizontal: 20 }}>
      <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
      {err ? <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 30 }}>{err}</Text> : <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          {s.author_id !== me && <Pressable onPress={() => flag('story', s.id)}><Text style={{ color: t.muted, fontSize: 13, fontFamily: F.med }}>Report</Text></Pressable>}
        </View>
        <View style={{ alignItems: 'center', marginTop: 16, paddingHorizontal: 24 }}>
          <Cover title={s.title} author={s.profiles?.username} color={colorFor(s.id)} url={s.cover ?? undefined} w={160} h={232} radius={18} font={18} />
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi, textAlign: 'center', marginTop: 18 }}>{s.title}</Text>
          <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>by @{s.profiles?.username ?? 'writer'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
            {[s.genre, s.status, s.language, s.rating === 'Everyone' ? 'Everyone' : s.rating === 'Teen' ? 'Teen 13+' : 'Mature 18+'].map((x) => (
              <View key={x} style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2 }}><Text style={{ color: t.link, fontSize: 12, fontFamily: F.med }}>{x}</Text></View>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 20 }}>
          <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 22, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>{chs.length}</Text><Text style={{ color: t.muted, fontSize: 11.5, fontFamily: F.reg }}>Chapters</Text>
          </View>
          <Pressable onPress={like} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 22, backgroundColor: likes.mine ? t.accent : t.card, borderWidth: 1, borderColor: t.border }}>
            <Text style={{ color: likes.mine ? t.accentText : t.text, fontSize: 19, fontFamily: F.semi }}>♥ {likes.count}</Text><Text style={{ color: likes.mine ? t.accentText : t.muted, fontSize: 11.5, fontFamily: F.reg }}>{likes.mine ? 'Liked' : 'Like'}</Text>
          </Pressable>
        </View>

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Blurb</Text>
        <Text numberOfLines={more ? undefined : 6} style={{ color: t.muted, fontSize: 14, lineHeight: 22, fontFamily: F.reg, marginHorizontal: 20, marginTop: 8 }}>{s.blurb || 'No blurb yet.'}</Text>
        {s.blurb.length > 260 && <Pressable onPress={() => setMore(!more)}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginHorizontal: 20, marginTop: 6 }}>{more ? 'Show less' : 'Read more'}</Text></Pressable>}
        {s.tags?.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 20, marginTop: 14 }}>
            {s.tags.map((x) => <Text key={x} style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>#{x}</Text>)}
          </View>
        )}
        <Text style={{ color: t.muted, fontSize: 11.5, fontFamily: F.reg, marginHorizontal: 20, marginTop: 10 }}>{s.copyright}</Text>

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 24 }}>Comments</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginHorizontal: 20, marginTop: 10 }}>
          <TextInput value={text} onChangeText={setText} placeholder={me ? 'Say something kind' : 'Sign in to comment'} editable={!!me} placeholderTextColor={t.muted} maxLength={1000}
            style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: t.card2, color: t.text, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 14.5 }} />
          <Pressable onPress={me ? send : () => navigation.navigate('Account')} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.accentText, fontSize: 18 }}>↑</Text>
          </Pressable>
        </View>
        {cm.map((c) => (
          <View key={c.id} style={{ marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 20, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.link, fontSize: 12.5, fontFamily: F.semi }}>@{c.profiles?.username ?? 'writer'}</Text>
              {c.user_id === me || s.author_id === me
                ? <Pressable onPress={() => guard(async () => { await deleteComment(c.id); setCm(await loadComments(id)); })}><Text style={{ color: t.muted, fontSize: 12 }}>Delete</Text></Pressable>
                : <Pressable onPress={() => flag('comment', c.id)}><Text style={{ color: t.muted, fontSize: 12 }}>Report</Text></Pressable>}
            </View>
            <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, fontFamily: F.reg, marginTop: 4 }}>{c.body}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: t.bg + 'EE' }}>
        <Pressable onPress={read} disabled={busy || chs.length === 0} style={{ height: 56, borderRadius: 28, overflow: 'hidden', opacity: chs.length ? 1 : 0.5 }}>
          <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {busy ? <ActivityIndicator color={t.accentText} /> : <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>{chs.length ? 'Read this story' : 'No chapters released yet'}</Text>}
          </Grad>
        </Pressable>
      </View>
    </View>
  );
}
