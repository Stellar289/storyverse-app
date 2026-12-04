import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, PanResponder, Pressable, Text, View } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Grad } from './Grad';
import { RotateIcon } from './Icons';
import { F, useTheme } from '../theme';

const W = 240;
const H = 360; // book covers are 2:3

type Pic = { uri: string; w: number; h: number };

// Crop, rotate and reposition a cover with a live preview. Calls onSave with a new picture file.
export default function CoverEditor({ source, onCancel, onSave }: { source: string | null; onCancel: () => void; onSave: (uri: string) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [pic, setPic] = useState<Pic | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const base = useRef({ x: 0, y: 0 });
  const live = useRef({ zoom: 1, off: { x: 0, y: 0 }, pic: null as Pic | null });
  live.current = { zoom, off, pic };

  useEffect(() => {
    setZoom(1); setOff({ x: 0, y: 0 }); setPic(null);
    if (!source) return;
    Image.getSize(source, (w, h) => setPic({ uri: source, w, h }), () => { Alert.alert('Could not open this picture'); onCancel(); });
  }, [source]); // eslint-disable-line react-hooks/exhaustive-deps

  const scaleOf = (p: Pic, z: number) => Math.max(W / p.w, H / p.h) * z;
  const clamp = (p: Pic, z: number, o: { x: number; y: number }) => {
    const s = scaleOf(p, z);
    const mx = Math.max(0, (p.w * s - W) / 2), my = Math.max(0, (p.h * s - H) / 2);
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { base.current = { ...live.current.off }; },
    onPanResponderMove: (_e, g) => {
      const { pic: p, zoom: z } = live.current;
      if (p) setOff(clamp(p, z, { x: base.current.x + g.dx, y: base.current.y + g.dy }));
    },
  })).current;

  const changeZoom = (z: number) => {
    if (!pic) return;
    const nz = Math.min(4, Math.max(1, z));
    setZoom(nz); setOff((o) => clamp(pic, nz, o));
  };

  const rotate = async () => {
    if (!pic) return;
    setBusy(true);
    try {
      const r = await ImageManipulator.manipulateAsync(pic.uri, [{ rotate: 90 }], { format: ImageManipulator.SaveFormat.JPEG, compress: 0.95 });
      setPic({ uri: r.uri, w: r.width, h: r.height }); setZoom(1); setOff({ x: 0, y: 0 });
    } catch { Alert.alert('Could not rotate this picture'); }
    setBusy(false);
  };

  const save = async () => {
    if (!pic) return;
    setBusy(true);
    try {
      const s = scaleOf(pic, zoom);
      const left = (W - pic.w * s) / 2 + off.x, top = (H - pic.h * s) / 2 + off.y;
      const originX = Math.max(0, Math.round(-left / s)), originY = Math.max(0, Math.round(-top / s));
      const width = Math.min(pic.w - originX, Math.round(W / s)), height = Math.min(pic.h - originY, Math.round(H / s));
      const r = await ImageManipulator.manipulateAsync(pic.uri, [{ crop: { originX, originY, width, height } }, { resize: { width: 600 } }], { format: ImageManipulator.SaveFormat.JPEG, compress: 0.88 });
      const dir = `${FileSystem.documentDirectory}covers/`;
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
      const to = `${dir}c-${Date.now().toString(36)}.jpg`;
      await FileSystem.copyAsync({ from: r.uri, to });
      onSave(to);
    } catch {
      Alert.alert('Could not save the cover', 'Try a different picture.');
    }
    setBusy(false);
  };

  const s = pic ? scaleOf(pic, zoom) : 1;
  return (
    <Modal visible={!!source} animationType="slide" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}>
        <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi }}>Edit cover</Text>
        <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg, marginTop: 4 }}>Drag to reposition. Use the buttons to zoom and rotate.</Text>
        <View style={{ width: W, height: H, marginTop: 20, borderRadius: 16, overflow: 'hidden', backgroundColor: t.card2, elevation: 6, shadowColor: '#10162F', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }} {...pan.panHandlers}>
          {pic ? (
            <Image source={{ uri: pic.uri }} resizeMode="stretch"
              style={{ position: 'absolute', width: pic.w * s, height: pic.h * s, left: (W - pic.w * s) / 2 + off.x, top: (H - pic.h * s) / 2 + off.y }} />
          ) : <ActivityIndicator style={{ flex: 1 }} color={t.accent} />}
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20, alignItems: 'center' }}>
          <Pressable onPress={() => changeZoom(zoom - 0.25)} style={btn(t)}><Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi }}>-</Text></Pressable>
          <Text style={{ color: t.muted, width: 52, textAlign: 'center', fontFamily: F.med }}>{Math.round(zoom * 100)}%</Text>
          <Pressable onPress={() => changeZoom(zoom + 0.25)} style={btn(t)}><Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi }}>+</Text></Pressable>
          <Pressable onPress={rotate} disabled={busy} accessibilityLabel="Rotate" style={btn(t)}><RotateIcon color={t.text} size={22} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 'auto', paddingHorizontal: 20, width: '100%' }}>
          <Pressable onPress={onCancel} style={{ flex: 1, height: 52, borderRadius: 18, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.text, fontFamily: F.med }}>Cancel</Text>
          </Pressable>
          <Pressable onPress={save} disabled={busy || !pic} style={{ flex: 1.4, height: 52, borderRadius: 18, overflow: 'hidden' }}>
            <Grad diagonal={false} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              {busy ? <ActivityIndicator color={t.accentText} /> : <Text style={{ color: t.accentText, fontFamily: F.semi }}>Use this cover</Text>}
            </Grad>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const btn = (t: ReturnType<typeof useTheme>) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: t.card2, alignItems: 'center' as const, justifyContent: 'center' as const });
