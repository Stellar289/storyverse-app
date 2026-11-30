import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { Project, SNote, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'ProjNotes'>;

export default function ProjNotes({ route, navigation }: Props) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [editing, setEditing] = useState<SNote | 'new' | null>(null);

  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); }, [pid]));
  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const commit = async (next: Project) => { setP({ ...next }); await saveProject(next); };
  const cur = editing && editing !== 'new' ? editing : undefined;
  const notes = [...p.notes].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={{ color: t.link, fontSize: 12, fontFamily: F.semi, letterSpacing: 1 }}>{p.title.toUpperCase()}</Text>
        </Pressable>
        <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi, marginTop: 4 }}>Notes</Text>
        <Text style={{ color: t.muted, fontSize: 14, fontFamily: F.reg, marginTop: 4 }}>Ideas, reminders and plot threads for this story.</Text>
      </View>
      <FlatList
        data={notes}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 30, fontFamily: F.reg }}>No notes yet.</Text>}
        renderItem={({ item: n }) => (
          <Pressable onPress={() => setEditing(n)} style={{ marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
            <Text style={{ color: t.text, fontSize: 15, lineHeight: 24, fontFamily: F.serif }}>{n.text}</Text>
            <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 10 }}>{new Date(n.createdAt).toLocaleDateString()}</Text>
          </Pressable>
        )}
      />
      <Pressable onPress={() => setEditing('new')} style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, height: 54, paddingHorizontal: 24, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>+ Add note</Text>
      </Pressable>

      <FormModal
        visible={editing !== null}
        title={cur ? 'Edit note' : 'New note'}
        fields={[{ key: 'text', label: 'Note', multiline: true }]}
        initial={cur ? { text: cur.text } : undefined}
        onClose={() => setEditing(null)}
        onSave={(v) => {
          setEditing(null);
          commit({ ...p, notes: cur ? p.notes.map((n) => (n.id === cur.id ? { ...n, text: v.text.trim() } : n)) : [...p.notes, { id: uid(), text: v.text.trim(), createdAt: Date.now() }] });
        }}
        onDelete={cur ? () => { setEditing(null); commit({ ...p, notes: p.notes.filter((n) => n.id !== cur.id) }); } : undefined}
      />
    </View>
  );
}
