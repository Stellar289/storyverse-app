import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { AiConfig, PROVIDERS, askAi, aiReady, defaultAi, isKeyless, loadAi, saveAi } from '../lib/ai';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

export default function AiSetup({ navigation }: NativeStackScreenProps<RootParams, 'AiSetup'>) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [c, setC] = useState<AiConfig>(defaultAi);
  const [test, setTest] = useState<{ busy: boolean; msg: string; ok?: boolean }>({ busy: false, msg: '' });
  useEffect(() => { loadAi().then(setC); }, []);
  const change = (p: Partial<AiConfig>) => { const n = { ...c, ...p }; setC(n); saveAi(n); };
  const prov = PROVIDERS.find((p) => p.name === c.provider);

  const run = async () => {
    setTest({ busy: true, msg: '' });
    try {
      const r = await askAi({ ...c, enabled: true }, 'Reply with one short friendly sentence.', 'Say hello to a reader.');
      setTest({ busy: false, ok: true, msg: r });
    } catch (e: any) {
      setTest({ busy: false, ok: false, msg: e?.message ?? 'Failed.' });
    }
  };

  const box = { marginHorizontal: 20, marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: t.card } as const;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>AI helper</Text>
        </View>
        <View style={box}>
          <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>Optional and free</Text>
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 6 }}>
            The AI helper powers passage explanations, the Story Assistant and idea questions. It starts on a free service that needs no sign-up. When you tap a help button, only the text you asked about is sent to that service. Turn it off any time and the app keeps working with basic offline help. For more speed or privacy, use your own free key from another service.
          </Text>
        </View>
        <View style={[box, { flexDirection: 'row', alignItems: 'center' }]}>
          <Text style={{ flex: 1, color: t.text, fontSize: 15, fontFamily: F.med }}>Turn on AI help</Text>
          <Switch value={c.enabled} onValueChange={(v) => change({ enabled: v })} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff" />
        </View>
        <View style={box}>
          <Text style={lab(t)}>SERVICE</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PROVIDERS.map((p) => {
              const on = p.name === c.provider;
              return (
                <Pressable key={p.name} onPress={() => change({ provider: p.name, baseUrl: p.baseUrl, endpoint: p.endpoint, model: p.model })}
                  style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 20, backgroundColor: on ? t.accent : t.card2 }}>
                  <Text style={{ color: on ? t.accentText : t.text, fontFamily: F.med, fontSize: 13 }}>{p.name}</Text>
                </Pressable>
              );
            })}
          </View>
          {prov && !prov.keyless && (
            <Pressable onPress={() => Linking.openURL(prov.keyUrl)}>
              <Text style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginTop: 12 }}>Get a free key from {prov.name} ›</Text>
            </Pressable>
          )}
          {!isKeyless(c) && <Text style={lab(t)}>API KEY</Text>}
          {!isKeyless(c) && <TextInput value={c.apiKey} onChangeText={(v) => change({ apiKey: v })} autoCapitalize="none" autoCorrect={false} secureTextEntry placeholder="Paste your key here" placeholderTextColor={t.muted}
            style={{ height: 46, borderRadius: 14, backgroundColor: t.card2, color: t.text, paddingHorizontal: 14, fontFamily: F.reg }} />}
          <Text style={lab(t)}>MODEL</Text>
          <TextInput value={c.model} onChangeText={(v) => change({ model: v })} autoCapitalize="none" autoCorrect={false}
            style={{ height: 46, borderRadius: 14, backgroundColor: t.card2, color: t.text, paddingHorizontal: 14, fontFamily: F.reg }} />
          <Pressable onPress={run} disabled={test.busy || (!isKeyless(c) && c.apiKey.trim().length < 9)} style={{ marginTop: 16, height: 46, borderRadius: 23, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: !isKeyless(c) && c.apiKey.trim().length < 9 ? 0.4 : 1 }}>
            {test.busy ? <ActivityIndicator color={t.accentText} /> : <Text style={{ color: t.accentText, fontFamily: F.semi }}>Test the connection</Text>}
          </Pressable>
          {test.msg ? <Text style={{ color: test.ok ? '#4CAF7A' : '#E5604D', marginTop: 12, fontFamily: F.reg, fontSize: 13, lineHeight: 19 }}>{test.msg}</Text> : null}
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 12 }}>
            Status: {aiReady(c) ? 'on' : 'off. Basic help is used instead.'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
const lab = (t: { muted: string }) => ({ color: t.muted, fontSize: 11, letterSpacing: 1, fontFamily: F.semi, marginTop: 16, marginBottom: 8 }) as const;
