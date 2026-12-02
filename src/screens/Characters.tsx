import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { Character, Project, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, coverColors, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Characters'>;

const colorOf = (name: string) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return coverColors[h % coverColors.length];
};

export default function Characters({ route, navigation }: Props) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [filter, setFilter] = useState<'All' | 'Main' | 'Supporting'>('All');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Character | 'new' | null>(null);

  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); }, [pid]));
  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const commit = async (next: Project) => { setP({ ...next }); await saveProject(next); };
  const needle = q.trim().toLowerCase();
  const shown = p.characters.filter((c) =>
    (filter === 'All' || c.kind === filter) &&
    (!needle || `${c.name} ${c.role} ${c.trait} ${c.notes} ${c.relationships ?? ''} ${c.backstory ?? ''} ${c.secrets ?? ''}`.toLowerCase().includes(needle)));
  const count = (k: 'Main' | 'Supporting') => p.characters.filter((c) => c.kind === k).length;
  const cur = editing && editing !== 'new' ? editing : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={{ color: t.link, fontSize: 12, fontFamily: F.semi, letterSpacing: 1 }}>{p.title.toUpperCase()}</Text>
        </Pressable>
        <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi, marginTop: 4 }}>Characters</Text>
      </View>
      <TextInput value={q} onChangeText={setQ} placeholder="Search characters, roles, relationships" placeholderTextColor={t.muted}
        style={{ marginHorizontal: 20, marginTop: 14, height: 46, borderRadius: 14, backgroundColor: t.card, paddingHorizontal: 14, color: t.text, fontSize: 14, fontFamily: F.reg }} />
      <View style={{ flexDirection: 'row', gap: 8, padding: 20, paddingBottom: 14 }}>
        {([['All', p.characters.length], ['Main', count('Main')], ['Supporting', count('Supporting')]] as const).map(([k, n]) => {
          const on = filter === k;
          return (
            <Pressable key={k} onPress={() => setFilter(k)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
              <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{k} {n}</Text>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        data={shown}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 30, fontFamily: F.reg }}>No characters yet.</Text>}
        renderItem={({ item: c }) => (
          <Pressable onPress={() => setEditing(c)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginHorizontal: 20, marginBottom: 12, padding: 14, borderRadius: 18, backgroundColor: t.card }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colorOf(c.name), alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 18, fontFamily: F.semi }}>{c.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontFamily: F.med }}>{c.name}</Text>
              <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 3 }}>{[c.role, c.kind].filter(Boolean).join(' · ')}</Text>
              {c.trait ? (
                <View style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10, backgroundColor: t.card2 }}>
                  <Text style={{ color: t.link, fontSize: 11, fontFamily: F.reg }}>{c.trait}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
      <Pressable onPress={() => setEditing('new')} style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, height: 54, paddingHorizontal: 24, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>+ Add character</Text>
      </Pressable>

      <FormModal
        visible={editing !== null}
        title={cur ? 'Edit character' : 'New character'}
        fields={[
          { key: 'name', label: 'Name' },
          { key: 'role', label: 'Role', placeholder: 'Cartographer, guide, rival…' },
          { key: 'kind', label: 'Importance', options: ['Main', 'Supporting'] },
          { key: 'trait', label: 'Key trait', placeholder: 'Loyal, restless, funny…' },
          { key: 'age', label: 'Age or relevant details' },
          { key: 'appearance', label: 'Appearance', multiline: true },
          { key: 'strengths', label: 'Strengths', multiline: true },
          { key: 'weaknesses', label: 'Weaknesses', multiline: true },
          { key: 'fears', label: 'Fears', multiline: true },
          { key: 'motivations', label: 'Motivations', multiline: true },
          { key: 'backstory', label: 'Backstory', multiline: true },
          { key: 'relationships', label: 'Relationships', multiline: true, placeholder: 'Who they love, trust, fear or hate' },
          { key: 'secrets', label: 'Secrets', multiline: true },
          { key: 'arc', label: 'Character arc', multiline: true },
          { key: 'appearances', label: 'Important appearances', multiline: true, placeholder: 'Chapters or scenes where they matter' },
          { key: 'notes', label: 'Notes', multiline: true },
        ]}
        initial={cur ? { name: cur.name, role: cur.role, kind: cur.kind, trait: cur.trait, notes: cur.notes, age: cur.age ?? '', appearance: cur.appearance ?? '', strengths: cur.strengths ?? '', weaknesses: cur.weaknesses ?? '', fears: cur.fears ?? '', motivations: cur.motivations ?? '', backstory: cur.backstory ?? '', relationships: cur.relationships ?? '', secrets: cur.secrets ?? '', arc: cur.arc ?? '', appearances: cur.appearances ?? '' } : undefined}
        onClose={() => setEditing(null)}
        onSave={(v) => {
          const data = {
            name: v.name.trim(), role: v.role.trim(), kind: v.kind as Character['kind'], trait: v.trait.trim(), notes: v.notes.trim(),
            age: v.age.trim(), appearance: v.appearance.trim(), strengths: v.strengths.trim(), weaknesses: v.weaknesses.trim(), fears: v.fears.trim(),
            motivations: v.motivations.trim(), backstory: v.backstory.trim(), relationships: v.relationships.trim(), secrets: v.secrets.trim(),
            arc: v.arc.trim(), appearances: v.appearances.trim(),
          };
          setEditing(null);
          commit({ ...p, characters: cur ? p.characters.map((c) => (c.id === cur.id ? { ...c, ...data } : c)) : [...p.characters, { id: uid(), ...data }] });
        }}
        onDelete={cur ? () => { setEditing(null); commit({ ...p, characters: p.characters.filter((c) => c.id !== cur.id) }); } : undefined}
      />
    </View>
  );
}
