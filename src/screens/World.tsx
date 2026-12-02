import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { Place, Project, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'World'>;
const KINDS: Place['kind'][] = ['Locations', 'History', 'Rules', 'Technology', 'Magic', 'Politics', 'Cultures'];
const SINGULAR: Record<Place['kind'], string> = { Locations: 'location', History: 'history entry', Rules: 'world rule', Technology: 'technology', Magic: 'magic system', Politics: 'political entry', Cultures: 'culture' };

export default function World({ route, navigation }: Props) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [kind, setKind] = useState<Place['kind']>('Locations');
  const [editing, setEditing] = useState<Place | 'new' | null>(null);

  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); }, [pid]));
  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  const commit = async (next: Project) => { setP({ ...next }); await saveProject(next); };
  const shown = p.places.filter((x) => x.kind === kind);
  const cur = editing && editing !== 'new' ? editing : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={{ color: t.link, fontSize: 12, fontFamily: F.semi, letterSpacing: 1 }}>{p.title.toUpperCase()}</Text>
        </Pressable>
        <Text style={{ color: t.text, fontSize: 30, fontFamily: F.semi, marginTop: 4 }}>World</Text>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 20 }}>
          {KINDS.map((k) => {
            const on = k === kind;
            const n = p.places.filter((x) => x.kind === k).length;
            return (
              <Pressable key={k} onPress={() => setKind(k)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
                <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{k} {n}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 30, fontFamily: F.reg }}>Nothing here yet. Add your first {SINGULAR[kind]}.</Text>}
        renderItem={({ item: x }) => (
          <Pressable onPress={() => setEditing(x)} style={{ marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 18, backgroundColor: t.card }}>
            <Text style={{ color: t.text, fontSize: 16, fontFamily: F.med }}>{x.name}</Text>
            {x.desc ? <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 4 }}>{x.desc}</Text> : null}
          </Pressable>
        )}
      />
      <Pressable onPress={() => setEditing('new')} style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, height: 54, paddingHorizontal: 24, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>+ Add {SINGULAR[kind]}</Text>
      </Pressable>

      <FormModal
        visible={editing !== null}
        title={cur ? 'Edit entry' : `New ${SINGULAR[kind]}`}
        fields={[
          { key: 'name', label: 'Name' },
          { key: 'kind', label: 'Type', options: [...KINDS] },
          { key: 'desc', label: 'Description', multiline: true },
          { key: 'connected', label: 'Connected characters', placeholder: 'Who is tied to this?' },
          { key: 'reference', label: 'Reference link or note', placeholder: 'A picture link, map note or source' },
        ]}
        initial={cur ? { name: cur.name, kind: cur.kind, desc: cur.desc, connected: cur.connected ?? '', reference: cur.reference ?? '' } : { kind }}
        onClose={() => setEditing(null)}
        onSave={(v) => {
          const data = { name: v.name.trim(), kind: v.kind as Place['kind'], desc: v.desc.trim(), connected: v.connected.trim(), reference: v.reference.trim() };
          setEditing(null);
          setKind(data.kind);
          commit({ ...p, places: cur ? p.places.map((x) => (x.id === cur.id ? { ...x, ...data } : x)) : [...p.places, { id: uid(), ...data }] });
        }}
        onDelete={cur ? () => { setEditing(null); commit({ ...p, places: p.places.filter((x) => x.id !== cur.id) }); } : undefined}
      />
    </View>
  );
}
