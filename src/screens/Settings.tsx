import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '../components/Slider';
import { BackIcon } from '../components/Icons';
import { GENRES } from '../lib/genres';
import { APP_VERSION, AppSettings, defaultApp, formatBytes, loadApp, saveApp, storageUsed } from '../lib/settings';
import { ReaderSettings, defaultSettings, loadSettings, saveSettings } from '../lib/store';
import { RootParams } from '../navTypes';
import { Appearance, F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Settings'>;

export default function Settings({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [rd, setRd] = useState<ReaderSettings>(defaultSettings);
  const [used, setUsed] = useState<number | null>(null);

  useEffect(() => {
    loadApp().then(setApp);
    loadSettings().then(setRd);
    storageUsed().then(setUsed);
  }, []);

  const changeApp = async (patch: Partial<AppSettings>) => setApp(await saveApp(patch));
  const changeRd = (patch: Partial<ReaderSettings>) => {
    const next = { ...rd, ...patch };
    setRd(next);
    saveSettings(next);
  };

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <>
      <Text style={{ color: t.link, fontSize: 12, fontFamily: F.semi, letterSpacing: 1, marginHorizontal: 20, marginTop: 22, marginBottom: 8 }}>{title.toUpperCase()}</Text>
      <View style={{ marginHorizontal: 20, borderRadius: 18, backgroundColor: t.card, overflow: 'hidden' }}>{children}</View>
    </>
  );

  const Row = ({ label, children, last }: { label: string; children: React.ReactNode; last?: boolean }) => (
    <View style={{ padding: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.border }}>
      <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg, marginBottom: 10 }}>{label}</Text>
      {children}
    </View>
  );

  const Chips = <T extends string | number>({ options, value, onPick, show }: { options: readonly T[]; value: T; onPick: (v: T) => void; show?: (v: T) => string }) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={String(o)} onPress={() => onPick(o)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
            <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{show ? show(o) : String(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>Settings</Text>
        </View>

        <Section title="Reading">
          <Row label="App theme">
            <Chips<Appearance> options={['System', 'Dark', 'Light']} value={app.appearance} onPick={(v) => changeApp({ appearance: v })} />
          </Row>
          <Row label="Book page theme">
            <Chips<ReaderSettings['theme']> options={['night', 'sepia', 'paper']} value={rd.theme} onPick={(v) => changeRd({ theme: v })} show={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
          </Row>
          <Row label="Font">
            <Chips<ReaderSettings['font']> options={['Literata', 'Rubik', 'Serif']} value={rd.font} onPick={(v) => changeRd({ font: v })} />
          </Row>
          <Row label={`Text size · ${rd.fontSize} pt`} last>
            <Slider value={(rd.fontSize - 14) / 12} track={t.border} fill={t.accent} onChange={(v) => changeRd({ fontSize: Math.round(14 + v * 12) })} />
          </Row>
        </Section>

        <Section title="Goals">
          <Row label="Daily reading goal">
            <Chips<number> options={[10, 20, 30, 45, 60]} value={app.dailyMinutes} onPick={(v) => changeApp({ dailyMinutes: v })} show={(v) => `${v} min`} />
          </Row>
          <Row label="Daily writing goal" last>
            <Chips<number> options={[250, 500, 1000, 1500, 2000]} value={app.dailyWords} onPick={(v) => changeApp({ dailyWords: v })} show={(v) => `${v} words`} />
          </Row>
        </Section>

        <Section title="Favorite genres">
          <View style={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GENRES.map((g) => {
              const on = app.genres.includes(g.name);
              return (
                <Pressable key={g.name} onPress={() => changeApp({ genres: on ? app.genres.filter((x) => x !== g.name) : [...app.genres, g.name] })}
                  style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
                  <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{g.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Library and storage">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16 }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Used on this phone</Text>
            <Text style={{ color: t.muted, fontSize: 15, fontFamily: F.reg }}>{used === null ? '…' : formatBytes(used)}</Text>
          </View>
        </Section>

        <Section title="Help">
          <Pressable onPress={() => navigation.navigate('ConnectionTest')} style={{ padding: 16 }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Connection test</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Check that books, covers and downloads can load</Text>
          </Pressable>
        </Section>

        <Section title="About">
          <Pressable onPress={() => Alert.alert('Your data stays with you', 'Your books, stories and settings are stored only on this phone. Nothing is uploaded. If you remove the app, they are removed too.')}
            style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: t.border }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Privacy</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16 }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Version</Text>
            <Text style={{ color: t.muted, fontSize: 15, fontFamily: F.reg }}>{APP_VERSION}</Text>
          </View>
        </Section>
      </ScrollView>
    </View>
  );
}
