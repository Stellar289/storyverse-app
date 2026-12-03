import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { loadNotes, loadVocab } from '../lib/store';
import { Appearance } from '../theme';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { SlidersIcon } from '../components/Icons';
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
    ['My Story Verse', [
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
      ['Sign in and sync', 'Keep your library on every device', () => nav.navigate('Settings'), 'Soon'],
      ['Reminders and backup', 'Daily nudge, back up and restore', () => nav.navigate('Settings')],
      ['Storage and privacy', 'Everything stays on this phone', () => nav.navigate('Settings')],
    ]],
    ['Support', [
      ['Connection test', 'Check that books and covers can load', () => nav.navigate('ConnectionTest')],
      ['About and licenses', 'Sources, credits and version', () => nav.navigate('About')],
    ]],
  ];
  const modes: [Appearance, string][] = [['System', 'Auto'], ['Dark', 'Dark'], ['Light', 'Light']];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        {/* Banner */}
        <View style={{ height: 190 + insets.top, backgroundColor: t.card2, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: t.accent, opacity: 0.16, right: -90, top: -130 }} />
          <View style={{ position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: t.link, opacity: 0.14, left: -90, bottom: -120 }} />
          <Pressable onPress={() => nav.navigate('Settings')} hitSlop={12} style={{ position: 'absolute', right: 20, top: insets.top + 14, width: 40, height: 40, borderRadius: 20, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
            <SlidersIcon color={t.text} size={20} />
          </Pressable>
        </View>

        {/* Avatar and name */}
        <View style={{ alignItems: 'center', marginTop: -54 }}>
          <View style={{ width: 108, height: 108, borderRadius: 54, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 40, fontFamily: F.semi }}>{app.name.charAt(0).toUpperCase()}</Text>
            </View>
          </View>
          <Pressable onPress={() => setEdit(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
            <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>{app.name}</Text>
            <Text style={{ color: t.link, fontSize: 13, fontFamily: F.reg }}>Edit</Text>
          </Pressable>
          <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 2 }}>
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
        <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, textAlign: 'center', marginTop: 22 }}>Story Verse · Read deeper. Write freely.</Text>
      </ScrollView>

      <FormModal
        visible={edit} title="Your name" fields={[{ key: 'name', label: 'Name' }]} initial={{ name: app.name }}
        onClose={() => setEdit(false)}
        onSave={async (v) => { setEdit(false); setApp(await saveApp({ name: v.name.trim() })); }}
      />
    </View>
  );
}
