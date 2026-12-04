import React, { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, BellIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import { NotifPrefs, Rem, Repeat, defaultPrefs, fmtDate, fmtTime, loadPrefs, loadReminders, savePrefs, saveReminders } from '../lib/reminders';
import { F, useTheme } from '../theme';

const REPEATS: [Repeat, string][] = [['once', 'Once'], ['daily', 'Every day'], ['weekly', 'Every week']];

export default function Reminders({ navigation }: any) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Rem[]>([]);
  const [prefs, setPrefs] = useState<NotifPrefs>(defaultPrefs);
  const [draft, setDraft] = useState<Rem | null>(null);

  useFocusEffect(useCallback(() => { loadReminders().then(setList); loadPrefs().then(setPrefs); }, []));

  const commit = async (next: Rem[]) => {
    setList(next);
    const ok = await saveReminders(next);
    if (!ok) Alert.alert('Notifications are off', 'Allow notifications for Sxiri in your phone settings so reminders can ring.');
  };
  const newDraft = (): Rem => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return { id: String(Date.now()), label: '', repeat: 'once', hour: d.getHours(), minute: 0, at: d.getTime(), on: true, quiet: false };
  };
  const pickDate = () => draft && DateTimePickerAndroid.open({
    value: new Date(draft.at), mode: 'date', minimumDate: new Date(),
    onChange: (_e, d) => { if (d) { const n = new Date(d); n.setHours(draft.hour, draft.minute, 0, 0); setDraft({ ...draft, at: n.getTime() }); } },
  });
  const pickTime = () => draft && DateTimePickerAndroid.open({
    value: new Date(draft.at), mode: 'time', is24Hour: false,
    onChange: (_e, d) => { if (d) { const n = new Date(draft.at); n.setHours(d.getHours(), d.getMinutes(), 0, 0); setDraft({ ...draft, hour: d.getHours(), minute: d.getMinutes(), at: n.getTime() }); } },
  });
  const save = async () => {
    if (!draft) return;
    if (draft.repeat === 'once' && draft.at <= Date.now()) { Alert.alert('Pick a time in the future', 'This date and time has already passed.'); return; }
    const next = list.some((r) => r.id === draft.id) ? list.map((r) => (r.id === draft.id ? draft : r)) : [...list, draft];
    setDraft(null);
    await commit(next);
  };
  const setPref = async (k: keyof NotifPrefs, v: boolean) => { const n = { ...prefs, [k]: v }; setPrefs(n); await savePrefs(n); };

  const chip = (on: boolean) => ({ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? t.accent : t.card2 });
  const row = (label: string, sub: string, k: keyof NotifPrefs) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 15, fontFamily: F.reg }}>{label}</Text>
        <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 2 }}>{sub}</Text>
      </View>
      <Switch value={prefs[k]} onValueChange={(v) => setPref(k, v)} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff" />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi, flex: 1 }}>Reminders</Text>
          <Pressable onPress={() => setDraft(newDraft())} accessibilityLabel="Add a reminder" style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <PlusIcon color={t.accentText} size={20} />
          </Pressable>
        </View>

        {list.length === 0 ? (
          <View style={{ margin: 20, padding: 26, borderRadius: 24, backgroundColor: t.card, alignItems: 'center' }}>
            <BellIcon color={t.accent} size={34} />
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi, marginTop: 10 }}>No reminders yet</Text>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4, textAlign: 'center' }}>Set a time to read or write. Choose any date and time you like.</Text>
            <Pressable onPress={() => setDraft(newDraft())} style={{ marginTop: 16, borderRadius: 18, overflow: 'hidden' }}>
              <Grad diagonal={false} style={{ paddingVertical: 12, paddingHorizontal: 26 }}><Text style={{ color: t.accentText, fontFamily: F.semi }}>Add a reminder</Text></Grad>
            </Pressable>
          </View>
        ) : list.map((r) => (
          <Pressable key={r.id} onPress={() => setDraft(r)} style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 22, backgroundColor: t.card }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: r.on ? t.text : t.muted, fontSize: 28, fontFamily: F.semi }}>{fmtTime(r.hour, r.minute)}</Text>
              <Text numberOfLines={1} style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 2 }}>
                {(r.label || 'Reminder')} · {r.repeat === 'once' ? fmtDate(r.at) : r.repeat === 'daily' ? 'Every day' : `Every ${new Date(r.at).toLocaleDateString([], { weekday: 'long' })}`}{r.quiet ? ' · Silent' : ''}
              </Text>
            </View>
            <Switch value={r.on} onValueChange={(v) => commit(list.map((x) => (x.id === r.id ? { ...x, on: v } : x)))} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff" />
          </Pressable>
        ))}

        <Text style={{ color: t.text, fontSize: 17, fontFamily: F.semi, marginHorizontal: 20, marginTop: 28, marginBottom: 10 }}>Notification preferences</Text>
        <View style={{ marginHorizontal: 20, padding: 16, borderRadius: 22, backgroundColor: t.card }}>
          {row('Reminders', 'Your scheduled reading and writing reminders', 'reminders')}
          {row('Sound and vibration', 'Turn off to keep every reminder silent', 'sound')}
          {row('Book and comic news', 'Highlights when the news page is added', 'news')}
          {row('Trending stories', 'Occasional suggestions', 'trending')}
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 8 }}>Reminders are scheduled on this phone and work offline. News and trending alerts need a server to send them, so they are saved as your choice for now.</Text>
        </View>
      </ScrollView>

      <Modal visible={!!draft} transparent animationType="slide" onRequestClose={() => setDraft(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          {draft && (
            <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: insets.bottom + 20 }}>
              <Text style={{ color: t.text, fontSize: 19, fontFamily: F.semi }}>{list.some((r) => r.id === draft.id) ? 'Edit reminder' : 'New reminder'}</Text>
              <TextInput value={draft.label} onChangeText={(v) => setDraft({ ...draft, label: v })} placeholder="Name (for example, Evening chapter)" placeholderTextColor={t.muted}
                style={{ height: 48, borderRadius: 16, backgroundColor: t.card2, color: t.text, paddingHorizontal: 16, fontFamily: F.reg, marginTop: 14 }} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <Pressable onPress={pickTime} style={{ flex: 1, padding: 14, borderRadius: 16, backgroundColor: t.card2 }}>
                  <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>Time</Text>
                  <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi, marginTop: 2 }}>{fmtTime(draft.hour, draft.minute)}</Text>
                </Pressable>
                <Pressable onPress={pickDate} disabled={draft.repeat === 'daily'} style={{ flex: 1.3, padding: 14, borderRadius: 16, backgroundColor: t.card2, opacity: draft.repeat === 'daily' ? 0.45 : 1 }}>
                  <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg }}>{draft.repeat === 'weekly' ? 'Starting on' : 'Date'}</Text>
                  <Text style={{ color: t.text, fontSize: 16, fontFamily: F.semi, marginTop: 5 }}>{fmtDate(draft.at)}</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                {REPEATS.map(([k, l]) => (
                  <Pressable key={k} onPress={() => setDraft({ ...draft, repeat: k })} style={chip(draft.repeat === k)}>
                    <Text style={{ color: draft.repeat === k ? t.accentText : t.text, fontSize: 13, fontFamily: F.med }}>{l}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
                <Text style={{ flex: 1, color: t.text, fontSize: 14, fontFamily: F.reg }}>Silent (no sound)</Text>
                <Switch value={draft.quiet} onValueChange={(v) => setDraft({ ...draft, quiet: v })} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff" />
              </View>
              <Text style={{ color: t.muted, fontSize: 11, fontFamily: F.reg, marginTop: 6 }}>Loud reminders use your phone's default notification sound. To pick a different tone, open your phone's notification settings for Sxiri, then "Reminders".</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                {list.some((r) => r.id === draft.id) && (
                  <Pressable onPress={async () => { const id = draft.id; setDraft(null); await commit(list.filter((r) => r.id !== id)); }} style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    <TrashIcon color="#E5736F" size={22} />
                  </Pressable>
                )}
                <Pressable onPress={() => setDraft(null)} style={{ flex: 1, height: 52, borderRadius: 18, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: t.text, fontFamily: F.med }}>Cancel</Text>
                </Pressable>
                <Pressable onPress={save} style={{ flex: 1.4, height: 52, borderRadius: 18, overflow: 'hidden' }}>
                  <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.accentText, fontFamily: F.semi }}>Save</Text></Grad>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
