import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { AppSettings, defaultApp, loadApp, saveApp } from '../lib/settings';
import { getReadingMinutes, loadBooks, readingStreak, readingToday } from '../lib/store';
import { F, useTheme } from '../theme';

export default function Profile() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [saved, setSaved] = useState(0);
  const [total, setTotal] = useState(0);
  const [today, setToday] = useState(0);
  const [streak, setStreak] = useState(0);
  const [edit, setEdit] = useState(false);

  useFocusEffect(useCallback(() => {
    loadApp().then(setApp);
    loadBooks().then((b) => setSaved(b.length));
    getReadingMinutes().then(setTotal);
    readingToday().then(setToday);
    readingStreak().then(setStreak);
  }, []));

  const pct = Math.min(1, today / Math.max(1, app.dailyMinutes));
  const hours = total >= 60 ? `${(total / 60).toFixed(1)}h` : `${Math.round(total)}m`;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: t.card2, borderWidth: 3, borderColor: t.link, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.text, fontSize: 32, fontFamily: F.semi }}>{app.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Pressable onPress={() => setEdit(true)}>
            <Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi, marginTop: 12 }}>{app.name}</Text>
          </Pressable>
          <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 3 }}>Stored on this phone · tap your name to change it</Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: 20, marginTop: 22, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi }}>Daily reading goal</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4 }}>{Math.round(today)} of {app.dailyMinutes} minutes today</Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 10 }}>
              <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginHorizontal: 20, marginTop: 14, paddingVertical: 14, borderRadius: 18, backgroundColor: t.card }}>
          {[[String(saved), 'Saved'], [hours, 'Reading time'], [String(streak), 'Day streak']].map(([v, l]) => (
            <View key={l} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{v}</Text>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{l}</Text>
            </View>
          ))}
        </View>

        <View style={{ marginHorizontal: 20, marginTop: 18, borderRadius: 18, backgroundColor: t.card, overflow: 'hidden' }}>
          {[['Reading preferences', 'Settings'], ['Downloads and storage', 'Settings'], ['Settings', 'Settings']].map(([label, to], i, arr) => (
            <Pressable key={label} onPress={() => nav.navigate(to)}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 50, paddingHorizontal: 16, borderBottomWidth: i === arr.length - 1 ? 0 : 1, borderBottomColor: t.border }}>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>{label}</Text>
              <Text style={{ color: t.muted, fontSize: 18 }}>›</Text>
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
