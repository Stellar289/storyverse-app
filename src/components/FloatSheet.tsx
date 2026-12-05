import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from './Icons';

export type SheetColors = { sheet: string; chip: string; head: string; muted: string; ring: string; border: string; accent: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  c: SheetColors;
  pages: ((go: (i: number) => void) => React.ReactNode)[]; // swipe sideways between them
  height?: number;
};

// A rounded floating panel that can be dragged up and down by its handle, and swiped sideways between pages.
// It is not a modal, so the page stays visible and touchable behind it while you adjust things.
export default function FloatSheet({ visible, onClose, c, pages, height }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const h = Math.min(height ?? 470, H * 0.7);
  const y = useRef(new Animated.Value(0)).current;
  const base = useRef(0);
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const w = W - 22;
  const go = (i: number) => { scroller.current?.scrollTo({ x: i * w, animated: true }); setPage(i); };
  const minY = -(H - h - insets.top - insets.bottom - 40); // highest it can go
  const maxY = h - 64; // lowest: only the handle shows

  useEffect(() => {
    if (visible) { y.setValue(0); base.current = 0; setPage(0); }
  }, [visible, y]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { y.stopAnimation((v) => { base.current = v; }); },
    onPanResponderMove: (_, g) => { y.setValue(Math.min(maxY, Math.max(minY, base.current + g.dy))); },
    onPanResponderRelease: (_, g) => { base.current = Math.min(maxY, Math.max(minY, base.current + g.dy)); },
  }), [y, minY, maxY]);

  if (!visible) return null;
  return (
    <Animated.View
      style={{
        position: 'absolute', left: 10, right: 10, bottom: insets.bottom + 10, height: h, borderRadius: 34, backgroundColor: c.sheet,
        borderWidth: 1, borderColor: c.border, overflow: 'hidden', transform: [{ translateY: y }], zIndex: 30, elevation: 20,
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
      }}
    >
      <View {...pan.panHandlers} style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: c.ring }} />
        <Pressable onPress={onClose} hitSlop={10} style={{ position: 'absolute', right: 14, top: 7, width: 28, height: 28, borderRadius: 14, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}>
          <CloseIcon color={c.muted} size={14} />
        </Pressable>
        {pages.length > 1 && (
          <View style={{ position: 'absolute', left: 16, top: 14, flexDirection: 'row', gap: 5 }}>
            {pages.map((_, i) => <View key={i} style={{ width: i === page ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? c.head : c.ring }} />)}
          </View>
        )}
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
        style={{ flex: 1 }}
      >
        {pages.map((p, i) => (
          <View key={i} style={{ width: w, flex: 1 }}>{p(go)}</View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

// Back to page one, used by buttons inside a page (the scroller is private, so pages ask by index).
export function VSlider({ value, onChange, icon, track, fill, bg, height = 150 }: {
  value: number; onChange: (v: number) => void; icon: React.ReactNode; track: string; fill: string; bg: string; height?: number;
}) {
  const [h, setH] = useState(height);
  const set = (y: number) => onChange(Math.min(1, Math.max(0, 1 - y / h)));
  return (
    <View
      style={{ width: 62, height, borderRadius: 24, backgroundColor: bg, overflow: 'hidden', justifyContent: 'flex-end' }}
      onLayout={(e) => setH(e.nativeEvent.layout.height || height)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => set(e.nativeEvent.locationY)}
      onResponderMove={(e) => set(e.nativeEvent.locationY)}
    >
      <View pointerEvents="none" style={{ height: `${value * 100}%`, backgroundColor: fill, opacity: 0.9 }} />
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 12, left: 0, right: 0, alignItems: 'center' }}>{icon}</View>
    </View>
  );
}
