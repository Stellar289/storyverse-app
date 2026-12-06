import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { loadNotes, loadVocab } from '../lib/store';
import { AccentKey, Appearance, StyleKey, accentKeys, accents, styleNames } from '../theme';
import FillImage from '../components/FillImage';
import Avatar from '../components/Avatar';
import { Grad } from '../components/Grad';
import { pickPicture } from '../lib/media';
import { ART } from '../lib/art.generated';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { CameraIcon, SlidersIcon } from '../components/Icons';
import Ring from '../components/Ring';
import { AppSettings, defaultApp, loadApp, saveApp } from '../lib/settings';
import { getReadingMinutes, lastDays, loadBooks, readingStreak, readingToday } from '../lib/store';
import { F, useTheme } from '../theme';

export default function Profile() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [saved, setSaved] = useState(0);
  const [finished, setFinished] = useState(0);
  const [total, setTotal] = useState(0);
  const [today, setToday] = useState(0);
  const [streak, setStreak] = useState(0);
  const [week, setWeek] = useState<{ label: string; minutes: number; today: boolean }[]>([]);
  const [edit, setEdit] = useState(false);
  const [vocab, setVocab] = useState(0);
  const [noteN, setNoteN] = useState(0);

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then((b) => { setSaved(b.length); setFinished(b.filter((x) => x.finished).length); });
    getReadingMinutes().then(setTotal);
    readingToday().then(setToday);
    readingStreak().then(setStreak);
    lastDays(7).then(setWeek);
    loadVocab().then((v) => setVocab(v.length));
    loadNotes().then((n) => setNoteN(n.length));
  }, []));

  const pct = today / Math.max(1, app.dailyMinutes);
  const hours = total >= 60 ? `${(total / 60).toFixed(1)}h` : `${Math.round(total)}m`;
  const since = app.since ? new Date(app.since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '';

  type Item = [string, string, () => void, string?];
  const groups: [string, Item[]][] = [
    ['My Sxiri', [
      ['My library', `${saved} book${saved === 1 ? '' : 's'} on this phone`, () => nav.navigate('Library')],
      ['Saved words', `${vocab} in your vocabulary`, () => nav.navigate('Saved', { tab: 'Words' })],
      ['Quotes and notes', `${noteN} saved passages and notes`, () => nav.navigate('Saved', { tab: 'Quotes' })],
      ['My stories', 'Studio projects and chapters', () => nav.navigate('Create')],
    ]],
    ['Preferences', [
      ['Reading settings', 'Font, size, spacing, page themes', () => nav.navigate('Settings')],
      ['Goals', `${app.dailyMinutes} min reading, ${app.dailyWords} words writing`, () => nav.navigate('Settings')],
      ['Favorite genres', app.genres.length ? app.genres.join(', ') : 'Choose what you love', () => nav.navigate('Settings')],
      ['AI helper', 'Optional explanations and story help', () => nav.navigate('AiSetup')],
    ]],
    ['Account and data', [
      ['Account, sync and security', 'Sign in, back up your stories, app lock', () => nav.navigate('Account')],
      ['Communities', 'Join writers and readers', () => nav.navigate('Communities')],
      ['Community stories', 'Read stories published in Sxiri', () => nav.navigate('Stories')],
      ['Reminders and backup', 'Daily nudge, back up and restore', () => nav.navigate('Settings')],
      ['Storage and privacy', 'Everything stays on this phone', () => nav.navigate('Settings')],
    ]],
    ['Support', [
      ['Connection test', 'Check that books and covers can load', () => nav.navigate('ConnectionTest')],
      ['About and licenses', 'Sources, credits and version', () => nav.navigate('About')],
    ]],
  ];
  const change = async (kind: 'avatar' | 'cover') => {
    try {
      const uri = await pickPicture(kind);
      if (uri) setApp(await saveApp(kind === 'avatar' ? { avatar: uri } : { cover: uri }));
    } catch {
      Alert.alert('Could not use that picture', 'Please try another image.');
    }
  };
  const modes: [Appearance, string][] = [['System', 'Auto'], ['Dark', 'Dark'], ['Light', 'Light']];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
        {/* Banner */}
        <View style={{ height: 190 + insets.top, backgroundColor: t.card2, overflow: 'hidden' }}>
          {app.cover ? (
            <Image source={{ uri: app.cover }} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          ) : ART['hero-profile'] ? (
            <FillImage source={ART['hero-profile']} />
          ) : (
            <Grad style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          )}
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.18)' }} />
          <Pressable onPress={() => nav.navigate('Settings')} hitSlop={12} style={{ position: 'absolute', right: 20, top: insets.top + 14, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}>
            <SlidersIcon color="#fff" size={20} />
          </Pressable>
          <Pressable onPress={() => change('cover')} hitSlop={8} style={{ position: 'absolute', left: 20, top: insets.top + 14, flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.45)' }}>
            <CameraIcon color="#fff" size={16} />
            <Text style={{ color: '#fff', fontSize: 12, fontFamily: F.med }}>Cover</Text>
          </Pressable>
        </View>

        {/* Avatar and name */}
        <View style={{ alignItems: 'center', marginTop: -54 }}>
          <Pressable onPress={() => change('avatar')} style={{ width: 108, height: 108, borderRadius: 54, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Avatar uri={app.avatar} name={app.name} size={96} />
            <View style={{ position: 'absolute', right: 4, bottom: 4, width: 30, height: 30, borderRadius: 15, backgroundColor: t.accent, borderWidth: 3, borderColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
              <CameraIcon color={t.accentText} size={14} />
            </View>
          </Pressable>
          <Pressable onPress={() => setEdit(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
            <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>{app.name}</Text>
            <Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>Edit</Text>
          </Pressable>
          {!!app.handle && <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginTop: 2 }}>@{app.handle.replace(/^@/, '')}</Text>}
          {!!app.bio && <Text style={{ color: t.text, fontSize: 14, fontFamily: F.reg, lineHeight: 20, textAlign: 'center', marginTop: 8, marginHorizontal: 32 }}>{app.bio}</Text>}
          <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 6 }}>
            {streak > 0 ? `${streak} day reading streak` : 'Start a reading streak today'}{since ? ` · Since ${since}` : ''}
          </Text>
        </View>

        {/* Goal ring */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginHorizontal: 20, marginTop: 22, padding: 18, borderRadius: 24, backgroundColor: t.card }}>
          <Ring progress={pct} color={t.accent} grad={t.grad} track={t.border}>
            <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>{Math.round(today)}</Text>
            <Text style={{ color: t.muted, fontSize: 10, fontFamily: F.reg }}>min</Text>
          </Ring>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>Daily reading goal</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4 }}>
              {pct >= 1 ? 'Goal reached. Well done!' : `${Math.max(0, app.dailyMinutes - Math.round(today))} more minutes to reach ${app.dailyMinutes}`}
            </Text>
            <Pressable onPress={() => nav.navigate('Settings')}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginTop: 8 }}>Change goal</Text></Pressable>
          </View>
        </View>

        {/* Week */}
        <View style={{ marginHorizontal: 20, marginTop: 12, padding: 18, borderRadius: 24, backgroundColor: t.card }}>
          <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi, marginBottom: 14 }}>This week</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {week.map((d, i) => (
              <View key={i} style={{ alignItems: 'center', gap: 8 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: d.minutes >= 1 ? t.accent : 'transparent', borderWidth: d.minutes >= 1 ? 0 : 1.5, borderColor: d.today ? t.accent : t.border, alignItems: 'center', justifyContent: 'center' }}>
                  {d.minutes >= 1 && <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>✓</Text>}
                </View>
                <Text style={{ color: d.today ? t.text : t.muted, fontSize: 12, fontFamily: d.today ? F.semi : F.reg }}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 12 }}>
          {[[String(saved), 'Books saved', t.link], [hours, 'Reading time', t.accent], [String(finished), 'Finished', '#4CAF7A']].map(([v, l, c]) => (
            <View key={l} style={{ flex: 1, paddingVertical: 16, paddingHorizontal: 12, borderRadius: 20, backgroundColor: t.card }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
              <Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi, marginTop: 10 }}>{v}</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </View>

        {/* Appearance quick switch */}
        <View style={{ marginHorizontal: 20, marginTop: 16, padding: 6, borderRadius: 22, backgroundColor: t.card, flexDirection: 'row' }}>
          {modes.map(([k, label]) => {
            const on = app.appearance === k;
            return (
              <Pressable key={k} onPress={async () => setApp(await saveApp({ appearance: k }))} style={{ flex: 1, height: 42, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.accent : 'transparent' }}>
                <Text style={{ color: on ? t.accentText : t.muted, fontSize: 13, fontFamily: on ? F.semi : F.med }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* App style */}
        <View style={{ marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 22, backgroundColor: t.card, borderWidth: t.style === 'glass' ? 1 : 0, borderColor: t.border }}>
          <Text style={{ color: t.text, fontSize: 14, fontFamily: F.semi, marginBottom: 12 }}>App style</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['regular', 'glass', 'mono'] as StyleKey[]).map((k) => {
              const on = app.style === k;
              const dk = t.mode === 'dark';
              const bg = k === 'mono' ? (dk ? '#000' : '#FFF') : k === 'glass' ? (dk ? '#1A1440' : '#D9DEFF') : (dk ? '#15151C' : '#F3F3F8');
              const bar = k === 'mono' ? (dk ? '#FFF' : '#000') : k === 'glass' ? '#8E7CFF' : t.accent;
              const card = k === 'glass' ? 'rgba(255,255,255,0.28)' : k === 'mono' ? (dk ? '#222' : '#E4E4E4') : (dk ? '#262630' : '#FFFFFF');
              return (
                <Pressable key={k} onPress={async () => setApp(await saveApp({ style: k }))} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                  <View style={{ width: '100%', height: 74, borderRadius: 16, backgroundColor: bg, borderWidth: 2.5, borderColor: on ? t.accent : t.border, padding: 8, gap: 5, justifyContent: 'center' }}>
                    <View style={{ height: 8, width: '55%', borderRadius: 4, backgroundColor: bar }} />
                    <View style={{ height: 18, borderRadius: 7, backgroundColor: card, borderWidth: k === 'glass' ? 1 : 0, borderColor: 'rgba(255,255,255,0.5)' }} />
                    <View style={{ height: 8, width: '80%', borderRadius: 4, backgroundColor: card }} />
                  </View>
                  <Text style={{ color: on ? t.text : t.muted, fontSize: 12, fontFamily: on ? F.semi : F.reg }}>{styleNames[k]}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, marginTop: 10 }}>Each style has a light and a dark version. Use the switch above to pick which.</Text>
        </View>

        {/* Color theme */}
        <View style={{ marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 22, backgroundColor: t.card }}>
          <Text style={{ color: t.text, fontSize: 14, fontFamily: F.semi, marginBottom: 12 }}>Color theme{t.style === 'mono' ? ' (not used in Black and white)' : ''}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', opacity: t.style === 'mono' ? 0.35 : 1 }}>
            {accentKeys.map((k: AccentKey) => {
              const on = app.accent === k;
              const g = t.mode === 'dark' ? accents[k].dark : accents[k].light;
              return (
                <Pressable key={k} onPress={async () => setApp(await saveApp({ accent: k }))} style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: on ? t.text : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    <Grad colors={g} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}>
                      {on && <Text style={{ color: accents[k].onDark, fontSize: 15, fontFamily: F.semi }}>✓</Text>}
                    </Grad>
                  </View>
                  <Text style={{ color: on ? t.text : t.muted, fontSize: 10, fontFamily: F.reg }}>{accents[k].name.split(' ')[0]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {groups.map(([title, items]) => (
          <View key={title} style={{ marginHorizontal: 20, marginTop: 22 }}>
            <Text style={{ color: t.muted, fontSize: 11, letterSpacing: 1, fontFamily: F.semi, marginBottom: 8, marginLeft: 4 }}>{title.toUpperCase()}</Text>
            <View style={{ borderRadius: 22, backgroundColor: t.card, overflow: 'hidden' }}>
              {items.map(([name, sub, go, badge], i) => (
                <Pressable key={name} onPress={go} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{name}</Text>
                    <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text>
                  </View>
                  {badge ? <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10, backgroundColor: t.card2, marginRight: 8 }}><Text style={{ color: t.link, fontSize: 11, fontFamily: F.med }}>{badge}</Text></View> : null}
                  <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 22 }}>Sxiri · Read deeper. Write freely.</Text>
      </ScrollView>

      <FormModal
        visible={edit} title="Edit profile" fields={[{ key: 'name', label: 'Name' }, { key: 'handle', label: 'Username', placeholder: 'e.g. storyfan' }, { key: 'bio', label: 'Bio', multiline: true, placeholder: 'Tell readers about yourself' }]} initial={{ name: app.name, handle: app.handle, bio: app.bio }}
        onClose={() => setEdit(false)}
        onSave={async (v) => { setEdit(false); setApp(await saveApp({ name: v.name.trim() || app.name, handle: v.handle.trim().replace(/^@/, ''), bio: v.bio.trim() })); }}
      />
    </View>
  );
}
