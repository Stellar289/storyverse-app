import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { AiConfig, aiReady, askAi, defaultAi, loadAi } from '../lib/ai';
import { Foundation, organizeIdea } from '../lib/storytools';
import { createProject, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

export default function IdeaToStory({ navigation }: NativeStackScreenProps<RootParams, 'IdeaToStory'>) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [idea, setIdea] = useState('');
  const [f, setF] = useState<Foundation | null>(null);
  const [ai, setAi] = useState<AiConfig>(defaultAi);
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { loadAi().then(setAi); }, []);

  const card = { padding: 16, borderRadius: 18, backgroundColor: t.card, marginTop: 12 } as const;
  const lab = { color: t.link, fontSize: 11, letterSpacing: 1, fontFamily: F.semi, marginBottom: 8 } as const;
  const line = { color: t.text, fontSize: 14.5, lineHeight: 21, fontFamily: F.reg, marginTop: 4 } as const;

  const askMore = async () => {
    setBusy(true); setErr('');
    try {
      setExtra(await askAi(ai, 'You help authors develop story ideas. Ask sharp, specific questions and offer a few possible directions. Never write the story for them. Under 180 words.', `Story idea: ${idea}\n\nGive 5 questions this author should answer, specific to this idea, and 3 possible directions to explore.`));
    } catch (e: any) { setErr(e?.message ?? 'Something went wrong.'); }
    setBusy(false);
  };

  const create = async () => {
    if (!f) return;
    const title = idea.trim().split(/\s+/).slice(0, 4).join(' ').replace(/[.,;:!?]+$/, '') || 'Untitled story';
    const p = await createProject(title, 'Other', 'Idea');
    const full = await loadProject(p.id);
    if (!full) return;
    full.overview = { ...full.overview, premise: f.premise, themes: f.themes.join(', '), conflict: f.conflict.join(' '), stakes: f.stakes.join(' ') };
    full.plot = f.beats;
    full.characters = f.characters.map((n) => ({ id: uid(), name: n, role: 'From your idea', kind: 'Main' as const, trait: '', notes: '' }));
    full.notes = [{ id: uid(), text: `Questions to answer:\n${f.questions.map((q) => `• ${q}`).join('\n')}`, createdAt: Date.now() }];
    await saveProject(full);
    navigation.replace('Project', { pid: p.id });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi }}>Idea to Story</Text>
        </View>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 20, fontFamily: F.reg, marginTop: 10 }}>
          Start with a spark, even one sentence. Story Verse organizes it and asks questions to help you think. You stay in control.
        </Text>
        <TextInput value={idea} onChangeText={(v) => { setIdea(v); if (f) setF(null); }} multiline placeholder="A lighthouse keeper discovers that the light is keeping something in…" placeholderTextColor={t.muted}
          style={{ marginTop: 16, minHeight: 110, borderRadius: 18, backgroundColor: t.card, color: t.text, padding: 16, fontSize: 16, lineHeight: 24, fontFamily: F.serif, textAlignVertical: 'top' }} />
        <Pressable disabled={idea.trim().length < 8} onPress={() => setF(organizeIdea(idea))} style={{ marginTop: 14, height: 52, borderRadius: 26, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: idea.trim().length < 8 ? 0.4 : 1 }}>
          <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Organize my idea</Text>
        </Pressable>

        {f && (
          <>
            <View style={card}><Text style={lab}>PREMISE</Text><Text style={line}>{f.premise}</Text></View>
            <View style={card}>
              <Text style={lab}>POSSIBLE THEMES</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {f.themes.map((x) => <View key={x} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2 }}><Text style={{ color: t.text, fontFamily: F.med, fontSize: 13 }}>{x}</Text></View>)}
              </View>
            </View>
            <View style={card}><Text style={lab}>QUESTIONS TO ANSWER</Text>{f.questions.map((q) => <Text key={q} style={line}>• {q}</Text>)}</View>
            <View style={card}><Text style={lab}>CONFLICT AND STAKES</Text>{[...f.conflict, ...f.stakes].map((q) => <Text key={q} style={line}>• {q}</Text>)}</View>
            {f.characters.length > 0 && <View style={card}><Text style={lab}>NAMES I NOTICED</Text><Text style={line}>{f.characters.join(', ')}. They will be added as characters, and you can change them.</Text></View>}
            <View style={card}>
              <Text style={lab}>A POSSIBLE STRUCTURE</Text>
              {f.beats.map((b, i) => <Text key={b.id} style={line}><Text style={{ fontFamily: F.med }}>{i + 1}. {b.title}.</Text> {b.desc}</Text>)}
            </View>

            {aiReady(ai) ? (
              <View style={card}>
                <Text style={lab}>SHARPER QUESTIONS (AI)</Text>
                {extra ? <Text style={line}>{extra}</Text> : (
                  <Pressable onPress={askMore} disabled={busy} style={{ height: 44, borderRadius: 22, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
                    {busy ? <ActivityIndicator color={t.accent} /> : <Text style={{ color: t.text, fontFamily: F.med }}>Ask for questions about this idea</Text>}
                  </Pressable>
                )}
                {err ? <Text style={{ color: '#E5604D', marginTop: 8, fontSize: 13 }}>{err}</Text> : null}
              </View>
            ) : (
              <Pressable onPress={() => navigation.navigate('AiSetup')} style={card}>
                <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg }}>This outline works offline. Connect the optional AI helper in Settings to get questions written for your exact idea. ›</Text>
              </Pressable>
            )}

            <Pressable onPress={create} style={{ marginTop: 18, height: 54, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>Create a story project from this</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
