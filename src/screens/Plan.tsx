import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FormModal from '../components/FormModal';
import { BackIcon } from '../components/Icons';
import { organizeIdea } from '../lib/storytools';
import { Beat, Project, loadProject, saveProject, uid } from '../lib/studio';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

type Props = NativeStackScreenProps<RootParams, 'Plan'>;

const TITLES = {
  overview: ['Story Overview', 'The big picture of your story.'],
  plot: ['Plot & Structure', 'The turning points that carry your story.'],
  timeline: ['Timeline', 'When things happen, in story order.'],
  research: ['Research & References', 'Sources, links and things to remember.'],
  saved: ['Saved Suggestions', 'Ideas you chose to keep.'],
} as const;

export default function Plan({ route, navigation }: Props) {
  const { pid, kind } = route.params;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Project | null>(null);
  const [form, setForm] = useState<string | null>(null); // id being edited, 'new', or 'overview'

  useFocusEffect(useCallback(() => { loadProject(pid).then(setP); }, [pid]));
  if (!p) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  const commit = async (n: Project) => { setP({ ...n }); await saveProject(n); };
  const [title, sub] = TITLES[kind];

  const card = { padding: 16, borderRadius: 18, backgroundColor: t.card, marginHorizontal: 20, marginTop: 12 } as const;
  const lab = { color: t.link, fontSize: 11, letterSpacing: 1, fontFamily: F.semi } as const;
  const body = { color: t.text, fontSize: 14.5, lineHeight: 21, fontFamily: F.reg, marginTop: 6 } as const;
  const empty = (msg: string) => (
    <View style={{ margin: 20, padding: 22, borderRadius: 18, backgroundColor: t.card }}>
      <Text style={{ color: t.muted, fontFamily: F.reg, textAlign: 'center', lineHeight: 20 }}>{msg}</Text>
    </View>
  );
  const move = <T,>(arr: T[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return arr;
    const c = [...arr];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  };

  let content: React.ReactNode = null;
  let fields: React.ComponentProps<typeof FormModal>['fields'] = [];
  let initial: Record<string, string> | undefined;
  let save: (v: Record<string, string>) => void = () => {};
  let del: (() => void) | undefined;
  let addLabel = '';

  if (kind === 'overview') {
    const o = p.overview;
    const rows: [keyof typeof o, string, string][] = [
      ['logline', 'LOGLINE', 'One sentence that sells your story.'], ['premise', 'PREMISE', 'What is it about?'],
      ['themes', 'THEMES', 'The ideas underneath.'], ['conflict', 'CONFLICT', 'What stands in the way?'],
      ['stakes', 'STAKES', 'What is lost if they fail?'], ['tone', 'TONE AND STYLE', 'How should it feel?'], ['ending', 'ENDING', 'Where is it heading?'],
    ];
    content = rows.map(([k, l, hint]) => (
      <Pressable key={k} onPress={() => setForm('overview')} style={card}>
        <Text style={lab}>{l}</Text>
        <Text style={[body, !o[k] && { color: t.muted, fontStyle: 'italic' }]}>{o[k] || hint}</Text>
      </Pressable>
    ));
    fields = rows.map(([k, l]) => ({ key: k, label: l.charAt(0) + l.slice(1).toLowerCase(), multiline: true }));
    fields[0] = { ...fields[0] };
    initial = { ...o };
    save = (v) => commit({ ...p, overview: { logline: v.logline.trim(), premise: v.premise.trim(), themes: v.themes.trim(), conflict: v.conflict.trim(), stakes: v.stakes.trim(), tone: v.tone.trim(), ending: v.ending.trim() } });
    addLabel = 'Edit overview';
  }

  if (kind === 'plot') {
    const acts: Beat['act'][] = ['Act 1', 'Act 2', 'Act 3'];
    const done = p.plot.filter((b) => b.done).length;
    const cur = p.plot.find((b) => b.id === form);
    content = p.plot.length === 0 ? (
      <>
        {empty('No turning points yet. Add your own, or start from a classic three-act outline you can reshape.')}
        <Pressable onPress={() => commit({ ...p, plot: organizeIdea(p.overview.premise || p.title).beats })} style={{ marginHorizontal: 20, height: 48, borderRadius: 24, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.text, fontFamily: F.semi }}>Start from a three-act outline</Text>
        </Pressable>
      </>
    ) : (
      <>
        <View style={{ marginHorizontal: 20, marginTop: 12 }}>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{done} of {p.plot.length} turning points written</Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: t.border, marginTop: 8 }}>
            <View style={{ width: `${(done / p.plot.length) * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.accent }} />
          </View>
        </View>
        {acts.map((a) => {
          const list = p.plot.filter((b) => b.act === a);
          if (!list.length) return null;
          return (
            <View key={a}>
              <Text style={[lab, { marginHorizontal: 20, marginTop: 20 }]}>{a.toUpperCase()}</Text>
              {list.map((b) => (
                <Pressable key={b.id} onPress={() => setForm(b.id)} style={[card, { flexDirection: 'row', gap: 12, alignItems: 'flex-start' }]}>
                  <Pressable onPress={() => commit({ ...p, plot: p.plot.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)) })} hitSlop={8}
                    style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: b.done ? t.accent : t.muted, backgroundColor: b.done ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {b.done && <Text style={{ color: t.accentText, fontSize: 13 }}>✓</Text>}
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{b.title}</Text>
                    {b.desc ? <Text style={[body, { marginTop: 4 }]}>{b.desc}</Text> : null}
                  </View>
                </Pressable>
              ))}
            </View>
          );
        })}
      </>
    );
    fields = [{ key: 'title', label: 'Turning point' }, { key: 'act', label: 'Act', options: [...acts] }, { key: 'desc', label: 'What happens', multiline: true }];
    initial = cur ? { title: cur.title, act: cur.act, desc: cur.desc } : undefined;
    save = (v) => commit({ ...p, plot: cur ? p.plot.map((b) => (b.id === cur.id ? { ...b, title: v.title.trim(), act: v.act as Beat['act'], desc: v.desc.trim() } : b)) : [...p.plot, { id: uid(), title: v.title.trim(), act: v.act as Beat['act'], desc: v.desc.trim(), done: false }] });
    del = cur ? () => commit({ ...p, plot: p.plot.filter((b) => b.id !== cur.id) }) : undefined;
    addLabel = '+ Add turning point';
  }

  if (kind === 'timeline') {
    const cur = p.timeline.find((e) => e.id === form);
    content = p.timeline.length === 0 ? empty('No events yet. Add the moments that shape your story, such as "Year 1", "Day 3" or "Before the war".') : (
      <View style={{ marginTop: 14, marginHorizontal: 20 }}>
        {p.timeline.map((e, i) => (
          <View key={e.id} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center', width: 16 }}>
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: t.accent, marginTop: 4 }} />
              {i < p.timeline.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: t.border }} />}
            </View>
            <Pressable onPress={() => setForm(e.id)} style={{ flex: 1, paddingBottom: 18 }}>
              <Text style={{ color: t.link, fontSize: 12, fontFamily: F.semi }}>{e.when || 'No date'}</Text>
              <Text style={{ color: t.text, fontSize: 15.5, fontFamily: F.med, marginTop: 2 }}>{e.title}</Text>
              {e.desc ? <Text style={body}>{e.desc}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                <Pressable onPress={() => commit({ ...p, timeline: move(p.timeline, i, -1) })} hitSlop={8}><Text style={{ color: t.muted, fontSize: 12 }}>↑ Earlier</Text></Pressable>
                <Pressable onPress={() => commit({ ...p, timeline: move(p.timeline, i, 1) })} hitSlop={8}><Text style={{ color: t.muted, fontSize: 12 }}>↓ Later</Text></Pressable>
              </View>
            </Pressable>
          </View>
        ))}
      </View>
    );
    fields = [{ key: 'title', label: 'Event' }, { key: 'when', label: 'When', placeholder: 'Year 3, spring' }, { key: 'desc', label: 'Details', multiline: true }];
    initial = cur ? { title: cur.title, when: cur.when, desc: cur.desc } : undefined;
    save = (v) => commit({ ...p, timeline: cur ? p.timeline.map((e) => (e.id === cur.id ? { ...e, title: v.title.trim(), when: v.when.trim(), desc: v.desc.trim() } : e)) : [...p.timeline, { id: uid(), title: v.title.trim(), when: v.when.trim(), desc: v.desc.trim() }] });
    del = cur ? () => commit({ ...p, timeline: p.timeline.filter((e) => e.id !== cur.id) }) : undefined;
    addLabel = '+ Add event';
  }

  if (kind === 'research') {
    const cur = p.research.find((r) => r.id === form);
    content = p.research.length === 0 ? empty('Keep sources, links and facts you need to remember here. They stay with this story only.') : p.research.map((r) => (
      <Pressable key={r.id} onPress={() => setForm(r.id)} style={card}>
        <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{r.title}</Text>
        {r.note ? <Text style={body}>{r.note}</Text> : null}
        {r.link ? (
          <Pressable onPress={() => Linking.openURL(/^https?:/i.test(r.link) ? r.link : `https://${r.link}`).catch(() => Alert.alert('Could not open the link'))}>
            <Text numberOfLines={1} style={{ color: t.link, fontSize: 13, fontFamily: F.med, marginTop: 8 }}>{r.link}</Text>
          </Pressable>
        ) : null}
      </Pressable>
    ));
    fields = [{ key: 'title', label: 'Title' }, { key: 'link', label: 'Link', placeholder: 'https://…' }, { key: 'note', label: 'Notes', multiline: true }];
    initial = cur ? { title: cur.title, link: cur.link, note: cur.note } : undefined;
    save = (v) => commit({ ...p, research: cur ? p.research.map((r) => (r.id === cur.id ? { ...r, title: v.title.trim(), link: v.link.trim(), note: v.note.trim() } : r)) : [...p.research, { id: uid(), title: v.title.trim(), link: v.link.trim(), note: v.note.trim() }] });
    del = cur ? () => commit({ ...p, research: p.research.filter((r) => r.id !== cur.id) }) : undefined;
    addLabel = '+ Add reference';
  }

  if (kind === 'saved') {
    content = p.saved.length === 0 ? empty('When the Story Assistant gives you an idea you like, tap Keep and it will be saved here.') : p.saved.map((s) => (
      <View key={s.id} style={card}>
        <Text style={body}>{s.text}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg }}>{s.source}</Text>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={() => commit({ ...p, notes: [{ id: uid(), text: s.text, createdAt: Date.now() }, ...p.notes], saved: p.saved.filter((x) => x.id !== s.id) })}><Text style={{ color: t.link, fontSize: 12, fontFamily: F.med }}>Move to notes</Text></Pressable>
            <Pressable onPress={() => commit({ ...p, saved: p.saved.filter((x) => x.id !== s.id) })}><Text style={{ color: '#E5604D', fontSize: 12, fontFamily: F.med }}>Delete</Text></Pressable>
          </View>
        </View>
      </View>
    ));
  }

  const showAdd = kind !== 'saved';
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 14 }}>
      <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <View>
          <Text style={{ color: t.link, fontSize: 11, fontFamily: F.semi, letterSpacing: 1 }}>{p.title.toUpperCase()}</Text>
          <Text style={{ color: t.text, fontSize: 26, fontFamily: F.semi }}>{title}</Text>
        </View>
      </View>
      <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginHorizontal: 20, marginTop: 4 }}>{sub}</Text>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>{content}</ScrollView>
      {showAdd && (
        <Pressable onPress={() => setForm(kind === 'overview' ? 'overview' : 'new')} style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, height: 54, paddingHorizontal: 24, borderRadius: 27, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>{addLabel}</Text>
        </Pressable>
      )}
      {showAdd && (
        <FormModal
          visible={form !== null} title={kind === 'overview' ? 'Story overview' : title} fields={fields} initial={kind === 'overview' ? initial : initial}
          onClose={() => setForm(null)}
          onSave={(v) => { setForm(null); save(v); }}
          onDelete={del ? () => { setForm(null); del?.(); } : undefined}
        />
      )}
    </View>
  );
}
