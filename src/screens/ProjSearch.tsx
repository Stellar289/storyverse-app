import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Hit, searchProject } from '../lib/storytools';
import { Project, loadProject } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

export default function ProjSearch({ route, navigation }: NativeStackScreenProps<RootParams, 'ProjSearch'>) {
  const { pid } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [q, setQ] = useState('');
  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); }, [pid]));
  const hits = useMemo(() => (p ? searchProject(p, q) : []), [p, q]);

  const open = (h: Hit) => {
    if (h.kind === 'Chapter') navigation.navigate('Editor', { pid, cid: h.ref });
    else if (h.kind === 'Character') navigation.navigate('Characters', { pid });
    else if (h.kind === 'Place') navigation.navigate('World', { pid });
    else if (h.kind === 'Note') navigation.navigate('ProjNotes', { pid });
    else if (h.kind === 'Plot') navigation.navigate('Plan', { pid, kind: 'plot' });
    else if (h.kind === 'Timeline') navigation.navigate('Plan', { pid, kind: 'timeline' });
    else if (h.kind === 'Research') navigation.navigate('Plan', { pid, kind: 'research' });
    else if (h.kind === 'Saved') navigation.navigate('Plan', { pid, kind: 'saved' });
    else navigation.navigate('Plan', { pid, kind: 'overview' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <TextInput autoFocus value={q} onChangeText={setQ} placeholder={p ? `Search “${p.title}”` : 'Search'} placeholderTextColor={t.muted}
          style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: t.card, color: t.text, paddingHorizontal: 18, fontFamily: F.reg, fontSize: 15 }} />
      </View>
      <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginHorizontal: 20, marginTop: 10, marginBottom: 4 }}>
        {q.trim().length < 2 ? 'Search chapters, characters, places, notes, plot, timeline and research in this story.' : hits.length ? `${hits.length} result${hits.length === 1 ? '' : 's'}` : 'Nothing found.'}
      </Text>
      <FlatList
        data={hits} keyExtractor={(h, i) => `${h.kind}-${h.ref}-${i}`} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item: h }) => (
          <Pressable onPress={() => open(h)} style={{ marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 16, backgroundColor: t.card }}>
            <Text style={{ color: t.link, fontSize: 11, letterSpacing: 1, fontFamily: F.semi }}>{h.kind.toUpperCase()}</Text>
            <Text numberOfLines={1} style={{ color: t.text, fontSize: 15, fontFamily: F.med, marginTop: 3 }}>{h.title}</Text>
            <Text numberOfLines={3} style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 4 }}>{h.snippet}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
