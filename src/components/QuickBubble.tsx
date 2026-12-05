import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlusIcon } from './Icons';
import { Summary, createProject, listProjects, loadProject, saveProject, uid } from '../lib/studio';
import { F, useTheme } from '../theme';

const SIZE = 54;

// A small round button you can drag anywhere. Tap it to jot an idea down from any screen;
// the idea lands in the notes of the story you pick.
export default function QuickBubble() {
  const t = useTheme();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pos = useRef(new Animated.ValueXY({ x: W - SIZE - 14, y: H * 0.62 })).current;
  const last = useRef({ x: W - SIZE - 14, y: H * 0.62 });
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [list, setList] = useState<Summary[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
    onPanResponderMove: (_, g) => {
      pos.setValue({
        x: Math.min(W - SIZE - 6, Math.max(6, last.current.x + g.dx)),
        y: Math.min(H - SIZE - insets.bottom - 90, Math.max(insets.top + 6, last.current.y + g.dy)),
      });
    },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) < 6) { setOpen(true); return; }
      const nx = Math.min(W - SIZE - 6, Math.max(6, last.current.x + g.dx));
      const ny = Math.min(H - SIZE - insets.bottom - 90, Math.max(insets.top + 6, last.current.y + g.dy));
      const sx = nx + SIZE / 2 < W / 2 ? 14 : W - SIZE - 14; // settle on the nearest side
      last.current = { x: sx, y: ny };
      Animated.spring(pos, { toValue: { x: sx, y: ny }, useNativeDriver: false, friction: 7 }).start();
    },
  }), [W, H, insets.bottom, insets.top, pos]);

  useEffect(() => {
    if (!open) return;
    setDone(false);
    listProjects().then((l) => { setList(l); setTarget((c) => c ?? l[0]?.id ?? null); });
  }, [open]);

  const save = async () => {
    const v = text.trim();
    if (!v) return;
    try {
      let id = target;
      if (!id) { const np = await createProject('Quick ideas', 'Other', 'Idea'); id = np.id; }
      const p = await loadProject(id);
      if (!p) return;
      p.notes.unshift({ id: uid(), text: v, createdAt: Date.now() });
      p.updatedAt = Date.now();
      await saveProject(p);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setText(''); setDone(true);
      setTimeout(() => setOpen(false), 650);
    } catch { /* keep the text so nothing is lost */ }
  };

  return (
    <>
      <Animated.View {...pan.panHandlers} style={{ position: 'absolute', left: 0, top: 0, transform: pos.getTranslateTransform(), zIndex: 60 }}>
        <View style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: t.bg, opacity: 0.94 }}>
          <PlusIcon color={t.accentText} size={24} />
        </View>
      </Animated.View>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />
          <View style={{ marginHorizontal: 10, marginBottom: 10, padding: 18, borderRadius: 32, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{done ? 'Saved to your notes' : 'Jot an idea'}</Text>
            <TextInput
              autoFocus value={text} onChangeText={setText} multiline placeholder="A line, a name, a twist..." placeholderTextColor={t.muted}
              style={{ marginTop: 12, minHeight: 90, maxHeight: 180, borderRadius: 22, backgroundColor: t.card2, color: t.text, padding: 16, fontFamily: F.reg, fontSize: 15, textAlignVertical: 'top' }}
            />
            {list.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                {list.slice(0, 5).map((p) => {
                  const on = target === p.id;
                  return (
                    <Pressable key={p.id} onPress={() => setTarget(p.id)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
                      <Text numberOfLines={1} style={{ maxWidth: 150, color: on ? t.accentText : t.text, fontSize: 12.5, fontFamily: on ? F.semi : F.reg }}>{p.title}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Pressable onPress={save} disabled={!text.trim()} style={{ marginTop: 14, height: 50, borderRadius: 25, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.4 }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Save idea</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
