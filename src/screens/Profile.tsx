import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { CreateIcon, InfoIcon, LibraryIcon, SlidersIcon } from '../components/Icons';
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

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then((b) => { setSaved(b.length); setFinished(b.filter((x) => x.finished).length); });
    getReadingMinutes().then(setTotal);
    readingToday().then(setToday);
    readingStreak().then(setStreak);
    lastDays(7).then(setWeek);
  }, []));

  const pct = today / Math.max(1, app.dailyMinutes);
  const hours = total >= 60 ? `${(total / 60).toFixed(1)}h` : `${Math.round(total)}m`;
  const since = app.since ? new Date(app.since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '';

  const menu: [string, string, React.ReactNode, () => void][] = [
    ['My library', `${saved} book${saved === 1 ? '' : 's'} on this phone`, <LibraryIcon key="a" color={t.accent} />, () => nav.navigate('Library')],
    ['My stories', 'Studio projects and chapters', <CreateIcon key="b" color={t.accent} />, () => nav.navigate('Create')],
    ['Settings', 'Theme, reading, goals and genres', <SlidersIcon key="c" color={t.accent} />, () => nav.navigate('Settings')],
    ['Help', 'Check your connection', <InfoIcon key="d" color={t.accent} />, () => nav.navigate('ConnectionTest')],
  ];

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
          <Ring progress={pct} color={t.accent} track={t.border}>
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

        {/* Menu */}
        <View style={{ marginHorizontal: 20, marginTop: 16, gap: 10 }}>
          {menu.map(([title, sub, icon, go]) => (
            <Pressable key={title} onPress={go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: t.card }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{title}</Text>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text>
              </View>
              <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <FormModal
        visible={edit} title="Your name" fields={[{ key: 'name', label: 'Name' }]} initial={{ name: app.name }}
        onClose={() => setEdit(false)}
        onSave={async (v) => { setEdit(false); setApp(await saveApp({ name: v.name.trim() })); }}
      />
    </View>
  );
}
