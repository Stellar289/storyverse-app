import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, Share, Switch, Text, TextInput, View } from 'react-native';
import { restoreBackup, shareBackup } from '../lib/backup';
import { CloudState, backUp, checkToken, cloudState, findExisting, restore, saveToken, signOut } from '../lib/cloud';
import { dictReady, downloadDict, removeDict } from '../lib/offlinedict';
import { GlowBar } from '../components/Grad';
import { Reminder, defaultReminder, loadReminder, setReminder } from '../lib/reminders';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '../components/Slider';
import { BackIcon, InfoIcon, LibraryIcon, SlidersIcon } from '../components/Icons';
import { GENRES } from '../lib/genres';
import { APP_VERSION, AppSettings, defaultApp, formatBytes, loadApp, saveApp, storageUsed } from '../lib/settings';
import { ReaderSettings, defaultSettings, loadNotes, loadSettings, loadVocab, saveSettings } from '../lib/store';
import { RootParams } from '../navTypes';
import { Appearance, F, readerThemes, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Settings'>;

const SAMPLE = 'Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, I thought I would sail about a little and see the watery part of the world.';
const bodyFont = (f: ReaderSettings['font']) =>
  f === 'Literata' ? 'Literata_400Regular' : f === 'Rubik' ? 'Rubik_400Regular' : f === 'Sans' ? Platform.select({ android: 'sans-serif', default: 'Helvetica' }) : Platform.select({ android: 'serif', default: 'Georgia' });
const THEMES = ['paper', 'classic', 'sepia', 'night', 'midnight'] as const;

export default function Settings({ navigation }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<AppSettings>(defaultApp);
  const [rem, setRem] = useState<Reminder>(defaultReminder);
  const [working, setWorking] = useState('');
  const [cloud, setCloud] = useState<CloudState>({ token: '', gist: '', last: 0 });
  const [tok, setTok] = useState('');
  const [cloudBusy, setCloudBusy] = useState('');
  useEffect(() => { cloudState().then(setCloud); }, []);
  const cloudRun = async (label: string, fn: () => Promise<string>) => {
    setCloudBusy(label);
    try { Alert.alert(label, await fn()); } catch (e: any) { Alert.alert('Cloud sync', e?.message ?? 'Something went wrong.'); }
    setCloud(await cloudState());
    setCloudBusy('');
  };
  const [dictOn, setDictOn] = useState(false);
  const [dictPct, setDictPct] = useState<number | null>(null);
  useEffect(() => { dictReady().then(setDictOn); }, []);
  useEffect(() => { loadReminder().then(setRem); }, []);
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

  const Head = ({ icon, title, sub }: { icon: React.ReactNode; title: string; sub?: string }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 26, marginBottom: 12 }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View>
        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi }}>{title}</Text>
        {sub ? <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{sub}</Text> : null}
      </View>
    </View>
  );

  const Card = ({ children }: { children: React.ReactNode }) => (
    <View style={{ marginHorizontal: 20, padding: 16, borderRadius: 22, backgroundColor: t.card }}>{children}</View>
  );

  const Stepper = ({ label, value, unit, step, min, max, onChange }: { label: string; value: number; unit: string; step: number; min: number; max: number; onChange: (v: number) => void }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => onChange(Math.max(min, value - step))} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.text, fontSize: 20 }}>−</Text>
        </Pressable>
        <Text style={{ color: t.text, fontSize: 15, fontFamily: F.semi, minWidth: 84, textAlign: 'center' }}>{value} {unit}</Text>
        <Pressable onPress={() => onChange(Math.min(max, value + step))} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.accentText, fontSize: 20 }}>+</Text>
        </Pressable>
      </View>
    </View>
  );

  const rt = readerThemes[rd.theme];

  const appearance: [Appearance, string][] = [['System', 'Auto'], ['Dark', 'Dark'], ['Light', 'Light']];
  const swatch = (k: Appearance) => (
    <View style={{ width: 62, height: 84, borderRadius: 14, overflow: 'hidden', flexDirection: k === 'System' ? 'row' : 'column' }}>
      {k === 'System' ? (
        <>
          <View style={{ flex: 1, backgroundColor: '#0B0B0F' }} />
          <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
        </>
      ) : (
        <View style={{ flex: 1, backgroundColor: k === 'Dark' ? '#0B0B0F' : '#FFFFFF', padding: 8, gap: 6 }}>
          <View style={{ height: 8, width: '60%', borderRadius: 4, backgroundColor: k === 'Dark' ? '#F5F5F7' : '#0E2240' }} />
          <View style={{ height: 5, borderRadius: 3, backgroundColor: k === 'Dark' ? '#3A3A46' : '#C9D6E8' }} />
          <View style={{ height: 5, width: '80%', borderRadius: 3, backgroundColor: k === 'Dark' ? '#3A3A46' : '#C9D6E8' }} />
          <View style={{ marginTop: 'auto', height: 14, borderRadius: 7, backgroundColor: t.accent }} />
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 34 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
            <BackIcon color={t.text} size={20} />
          </Pressable>
          <View>
            <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi }}>Settings</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg }}>Make Story Verse feel like yours.</Text>
          </View>
        </View>

        <Head icon={<SlidersIcon color={t.accent} />} title="Appearance" sub="Choose how the app looks" />
        <View style={{ flexDirection: 'row', gap: 12, marginHorizontal: 20 }}>
          {appearance.map(([k, label]) => {
            const on = app.appearance === k;
            return (
              <Pressable key={k} onPress={() => changeApp({ appearance: k })}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 20, backgroundColor: t.card, borderWidth: 2, borderColor: on ? t.accent : 'transparent' }}>
                {swatch(k)}
                <Text style={{ color: on ? t.text : t.muted, fontSize: 13, fontFamily: on ? F.semi : F.reg, marginTop: 10 }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Head icon={<LibraryIcon color={t.accent} />} title="Reading" sub="See your changes live" />
        <View style={{ marginHorizontal: 20, padding: 18, borderRadius: 22, backgroundColor: rt.bg, borderWidth: 1, borderColor: t.border }}>
          <Text style={{ color: rt.label, fontSize: 11, letterSpacing: 1, fontFamily: F.reg }}>CHAPTER 1</Text>
          <Text style={{ color: rt.text, fontSize: rd.fontSize, lineHeight: rd.fontSize * 1.7, fontFamily: bodyFont(rd.font), marginTop: 8 }}>{SAMPLE}</Text>
        </View>
        <View style={{ height: 12 }} />
        <Card>
          <Text style={{ color: t.muted, fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginBottom: 10 }}>PAGE THEME</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {THEMES.map((k) => {
              const on = rd.theme === k;
              return (
                <Pressable key={k} onPress={() => changeRd({ theme: k })} style={{ flex: 1, alignItems: 'center' }}>
                  <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: readerThemes[k].bg, borderWidth: 3, borderColor: on ? t.accent : t.border, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: readerThemes[k].text, fontSize: 16, fontFamily: F.serif }}>Aa</Text>
                  </View>
                  <Text style={{ color: on ? t.text : t.muted, fontSize: 12, fontFamily: on ? F.semi : F.reg, marginTop: 6 }}>{readerThemes[k].name.split(' ')[0]}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: t.muted, fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginTop: 20, marginBottom: 10 }}>FONT</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['Literata', 'Rubik', 'Serif', 'Sans'] as const).map((f) => {
              const on = rd.font === f;
              return (
                <Pressable key={f} onPress={() => changeRd({ font: f })} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, backgroundColor: on ? t.accent : t.card2 }}>
                  <Text style={{ fontSize: 20, color: on ? t.accentText : t.text, fontFamily: bodyFont(f) }}>Aa</Text>
                  <Text style={{ fontSize: 11, color: on ? t.accentText : t.muted, fontFamily: F.reg, marginTop: 2 }}>{f}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: t.muted, fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginTop: 20 }}>TEXT SIZE · {rd.fontSize} PT</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: t.text, fontSize: 13 }}>A</Text>
            <Slider value={(rd.fontSize - 14) / 12} track={t.border} fill={t.accent} onChange={(v) => changeRd({ fontSize: Math.round(14 + v * 12) })} />
            <Text style={{ color: t.text, fontSize: 22 }}>A</Text>
          </View>
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Daily goals" sub="Small steps, every day" />
        <Card>
          <Stepper label="Reading" value={app.dailyMinutes} unit="min" step={5} min={5} max={180} onChange={(v) => changeApp({ dailyMinutes: v })} />
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 10 }} />
          <Stepper label="Writing" value={app.dailyWords} unit="words" step={100} min={100} max={5000} onChange={(v) => changeApp({ dailyWords: v })} />
        </Card>

        <Head icon={<LibraryIcon color={t.accent} />} title="Favorite genres" sub="Used for your For You picks" />
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GENRES.map((g) => {
              const on = app.genres.includes(g.name);
              return (
                <Pressable key={g.name} onPress={() => changeApp({ genres: on ? app.genres.filter((x) => x !== g.name) : [...app.genres, g.name] })}
                  style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 20, backgroundColor: on ? t.accent : t.card2 }}>
                  <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{g.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Smart help" sub="Word lookup and passage explanations" />
        <Card>
          <Pressable onPress={() => navigation.navigate('AiSetup')} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>AI helper</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Optional. Add your own free key for richer explanations</Text>
            </View>
            <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>
          </Pressable>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable onPress={() => navigation.navigate('Saved', { tab: 'Words' })} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Saved words, quotes and notes</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Your vocabulary library</Text>
            </View>
            <Text style={{ color: t.muted, fontSize: 20 }}>›</Text>
          </Pressable>
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Reminders" sub="A gentle daily nudge, set on this phone" />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Daily reminder</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Read or write at your usual time</Text>
            </View>
            <Switch
              value={rem.on} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff"
              onValueChange={async (on) => {
                const next = { ...rem, on };
                setRem(next);
                const ok = await setReminder(next);
                if (!ok) { setRem({ ...next, on: false }); Alert.alert('Notifications are off', 'Allow notifications for Story Verse in your phone settings to use reminders.'); }
              }}
            />
          </View>
          {rem.on && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              {[8, 12, 18, 20, 21, 22].map((h) => {
                const on = rem.hour === h;
                return (
                  <Pressable key={h} onPress={async () => { const next = { ...rem, hour: h, minute: 0 }; setRem(next); await setReminder(next); }}
                    style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? t.accent : t.card2 }}>
                    <Text style={{ color: on ? t.accentText : t.text, fontSize: 13, fontFamily: F.med }}>{h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Your data" sub="Everything stays on this phone" />
        <Card>
          <Pressable
            disabled={!!working}
            onPress={async () => {
              setWorking('backup');
              try { const n = await shareBackup(); if (n === 0) Alert.alert('Backup created', 'No downloaded books were found, but your notes, words and stories are included.'); }
              catch (e: any) { Alert.alert('Backup failed', e?.message ?? 'Something went wrong.'); }
              setWorking('');
            }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Back up everything</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Library, stories, notes, words and settings in one file you can save to Drive or send to yourself</Text>
            {working === 'backup' ? <ActivityIndicator style={{ marginTop: 8, alignSelf: 'flex-start' }} color={t.accent} /> : null}
          </Pressable>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable
            disabled={!!working}
            onPress={() => Alert.alert('Restore a backup?', 'This adds the backup to what is on this phone. Items with the same name are replaced.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Choose file', onPress: async () => {
                setWorking('restore');
                try {
                  const n = await restoreBackup();
                  if (n !== null) Alert.alert('Restored', `${n} files restored. Close and reopen the app to see everything.`);
                } catch (e: any) { Alert.alert('Restore failed', e?.message ?? 'Something went wrong.'); }
                setWorking('');
              } },
            ])}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Restore from a backup</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Move to a new phone or recover your library</Text>
            {working === 'restore' ? <ActivityIndicator style={{ marginTop: 8, alignSelf: 'flex-start' }} color={t.accent} /> : null}
          </Pressable>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable onPress={async () => {
            const [w, n] = await Promise.all([loadVocab(), loadNotes()]);
            const text = ['STORY VERSE EXPORT', '', 'VOCABULARY', ...w.map((x) => `${x.word}: ${x.definition}`), '', 'SAVED PASSAGES AND NOTES', ...n.map((x) => `[${x.kind}] ${x.bookTitle} - ${x.text}${x.note ? `\nNote: ${x.note}` : ''}`)].join('\n');
            Share.share({ message: text });
          }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Export words, quotes and notes as text</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Send them to another app</Text>
          </Pressable>
        </Card>

        <Head icon={<SlidersIcon color={t.accent} />} title="Cloud sync" sub="Free, private, on your own GitHub" />
        <Card>
          {cloud.token ? (
            <>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Connected</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4, lineHeight: 18 }}>
                {cloud.last ? `Last sync: ${new Date(cloud.last).toLocaleString()}` : 'Nothing synced yet.'} Your stories, notes, words, shelves, goals and imported books are copied to a private page only you can open. Library books you downloaded are fetched again on the other phone.
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <Pressable disabled={!!cloudBusy} onPress={() => cloudRun('Backed up', async () => `${await backUp()} items saved to your cloud copy.`)} style={{ paddingHorizontal: 20, height: 42, borderRadius: 21, backgroundColor: t.accent, justifyContent: 'center' }}>
                  <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 14 }}>{cloudBusy === 'Backed up' ? 'Saving…' : 'Back up now'}</Text>
                </Pressable>
                <Pressable disabled={!!cloudBusy} onPress={() => Alert.alert('Restore from cloud?', 'This replaces the stories and notes on this phone with the cloud copy.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Restore', onPress: () => cloudRun('Restored', async () => `${await restore()} items restored. Close and reopen the app to see everything.`) }])} style={{ paddingHorizontal: 20, height: 42, borderRadius: 21, backgroundColor: t.card2, justifyContent: 'center' }}>
                  <Text style={{ color: t.text, fontFamily: F.semi, fontSize: 14 }}>Restore</Text>
                </Pressable>
                <Pressable onPress={async () => { await signOut(); setCloud(await cloudState()); }} style={{ paddingHorizontal: 14, height: 42, justifyContent: 'center' }}>
                  <Text style={{ color: t.link, fontFamily: F.med, fontSize: 13 }}>Disconnect</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Keep your data safe and move it between phones</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 6, lineHeight: 19 }}>
                1. Open github.com on your phone and sign in (free account).{'\n'}2. Settings, Developer settings, Personal access tokens, Tokens (classic), Generate new token.{'\n'}3. Tick only the “gist” permission, create it and copy the token.{'\n'}4. Paste it below. On a second phone, paste the same token and tap Restore.
              </Text>
              <TextInput value={tok} onChangeText={setTok} placeholder="Paste your token" placeholderTextColor={t.muted} autoCapitalize="none" autoCorrect={false} secureTextEntry
                style={{ marginTop: 12, height: 46, borderRadius: 14, backgroundColor: t.card2, color: t.text, paddingHorizontal: 14, fontFamily: F.reg }} />
              <Pressable disabled={!tok.trim() || !!cloudBusy} onPress={() => cloudRun('Connected', async () => {
                const who = await checkToken(tok.trim());
                await saveToken(tok.trim());
                const found = await findExisting(tok.trim());
                setTok('');
                return `Signed in as ${who}. ${found ? 'An earlier cloud copy was found. Tap Restore to load it.' : 'Tap Back up now to make the first copy.'}`;
              })} style={{ alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 22, height: 42, borderRadius: 21, backgroundColor: tok.trim() ? t.accent : t.card2, justifyContent: 'center' }}>
                <Text style={{ color: tok.trim() ? t.accentText : t.muted, fontFamily: F.semi, fontSize: 14 }}>{cloudBusy ? 'Checking…' : 'Connect'}</Text>
              </Pressable>
            </>
          )}
        </Card>

        <Head icon={<LibraryIcon color={t.accent} />} title="Offline dictionary" sub="Look up words with no internet" />
        <Card>
          <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>{dictOn ? 'Installed on this phone' : 'Not downloaded yet'}</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4, lineHeight: 18 }}>
            Over 100,000 words from Webster’s 1913 dictionary (public domain), about 16 MB. Word lookups use the online dictionary first and this one when you are offline or a word is missing.
          </Text>
          {dictPct !== null ? (
            <View style={{ marginTop: 14 }}>
              <GlowBar progress={dictPct} height={8} />
              <Text style={{ color: t.muted, fontSize: 12, marginTop: 6, fontFamily: F.reg }}>Downloading {Math.round(dictPct * 100)}%</Text>
            </View>
          ) : (
            <Pressable
              onPress={async () => {
                if (dictOn) { await removeDict(); setDictOn(false); return; }
                try { setDictPct(0); await downloadDict(setDictPct); setDictOn(true); }
                catch (e: any) { Alert.alert('Download failed', e?.message ?? 'Please try again.'); }
                setDictPct(null);
              }}
              style={{ alignSelf: 'flex-start', marginTop: 14, paddingHorizontal: 20, height: 42, borderRadius: 21, backgroundColor: dictOn ? t.card2 : t.accent, justifyContent: 'center' }}
            >
              <Text style={{ color: dictOn ? t.text : t.accentText, fontFamily: F.semi, fontSize: 14 }}>{dictOn ? 'Remove from phone' : 'Download'}</Text>
            </Pressable>
          )}
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Coming soon" sub="On the roadmap, not in this version" />
        <Card>
          {[
            ['Reading PDFs inside the app', 'PDFs open in your phone’s PDF app for now. EPUB, DOCX, DOC, ODT, RTF, TXT, HTML, Markdown and CBZ read in the app'],
            ['Community', 'Share stories, reading groups, beta readers'],
          ].map(([a, b], i) => (
            <View key={a} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: t.border }}>
              <Text style={{ color: t.text, fontSize: 14, fontFamily: F.reg }}>{a}</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{b}</Text>
            </View>
          ))}
        </Card>

        <Head icon={<InfoIcon color={t.accent} />} title="Storage and help" />
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Used on this phone</Text>
            <Text style={{ color: t.muted, fontSize: 15, fontFamily: F.reg }}>{used === null ? '…' : formatBytes(used)}</Text>
          </View>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable onPress={() => navigation.navigate('ConnectionTest')}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Connection test</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>Check that books, covers and downloads can load</Text>
          </Pressable>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable onPress={() => navigation.navigate('About')}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>About, licenses and sources</Text>
          </Pressable>
          <View style={{ height: 1, backgroundColor: t.border, marginVertical: 14 }} />
          <Pressable onPress={() => Alert.alert('Your data stays with you', 'Your books, stories and settings are stored only on this phone. Nothing is uploaded. If you remove the app, they are removed too.')}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>Privacy</Text>
          </Pressable>
        </Card>

        <View style={{ alignItems: 'center', marginTop: 28 }}>
          <Image source={require('../../assets/brand/adaptive-foreground.png')} style={{ width: 56, height: 56 }} />
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>Story Verse · version {APP_VERSION}</Text>
        </View>
      </ScrollView>
    </View>
  );
}
