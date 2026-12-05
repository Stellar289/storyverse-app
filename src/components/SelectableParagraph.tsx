import React, { useCallback, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, TextInput, TextStyle, View } from 'react-native';
import { F, ReaderTheme } from '../theme';
import { CloseIcon, CopyIcon, DictIcon, HeadphonesIcon, MarkerIcon, SparkleIcon } from './Icons';

export type PillAction = 'mark' | 'meaning' | 'explain' | 'copy' | 'listen' | 'close';
type Rect = { x: number; y: number; width: number; height: number };

type Props = {
  text: string;
  textStyle: TextStyle;
  th: ReaderTheme;
  active: boolean;
  tint?: string; // marker color
  onTap: () => void;
  onLongPress: () => void;
  onSelect: (text: string, firstWord: string) => void;
  onAction: (a: PillAction) => void;
  live?: boolean; // exact mode only: false draws plain text (cheap) until the paragraph is near the screen
  exact?: boolean; // true: drag native handles to pick exact letters; false: pick whole words
};

const PILL_H = 58;

// A paragraph. A normal one is plain selectable-looking text. After a long press it turns into
// words you can touch and drag across; a pill of actions floats above the chosen words.
export default function SelectableParagraph({ text, textStyle, th, active, tint, onTap, onLongPress, onSelect, onAction, exact, live = true }: Props) {
  const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);
  const rects = useRef<Rect[]>([]);
  const box = useRef({ x: 0, y: 0 });
  const wrap = useRef<View>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [width, setWidth] = useState(300);
  const anchor = useRef(-1);

  // index of the word nearest to a point inside the words area
  const hit = useCallback((px: number, py: number) => {
    let best = -1; let bd = 1e12;
    rects.current.forEach((r, i) => {
      if (!r) return;
      const cx = Math.min(Math.max(px, r.x), r.x + r.width);
      const cy = Math.min(Math.max(py, r.y), r.y + r.height);
      const d = (px - cx) ** 2 + (py - cy) ** 2 * 3;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }, [words]);

  const commit = (a: number, b: number) => {
    const lo = Math.min(a, b); const hi = Math.max(a, b);
    const r: [number, number] = [lo, hi];
    setRange(r);
    onSelect(words.slice(lo, hi + 1).join('').trim(), words[lo].trim());
  };

  // Own responder logic with page coordinates (locationX is relative to the touched child, so it is not used).
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const { pageX, pageY } = e.nativeEvent;
      wrap.current?.measureInWindow((x, y) => {
        box.current = { x, y };
        const i = hit(pageX - x, pageY - y);
        if (i >= 0) { anchor.current = i; commit(i, i); }
      });
    },
    onPanResponderMove: (e) => {
      const { pageX, pageY } = e.nativeEvent;
      const i = hit(pageX - box.current.x, pageY - box.current.y);
      if (i >= 0 && anchor.current >= 0) commit(anchor.current, i);
    },
    onPanResponderRelease: () => {},
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [hit, words]);

  const [rng, setRng] = useState<[number, number] | null>(null);
  const [lines, setLines] = useState<{ text: string; x: number; y: number; width: number; height: number }[]>([]);
  const input = useRef<TextInput>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touch = useRef<{ t: number; x: number; y: number } | null>(null);
  // when the reader closes the pill from outside, drop the highlight too
  React.useEffect(() => { if (!active && rng) { setRng(null); input.current?.blur(); } }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = (a: PillAction, icon: React.ReactNode, label: string) => (
    <Pressable key={a} onPress={() => onAction(a)} style={{ width: 50, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      {icon}
      <Text style={{ color: th.head, fontSize: 9.5, fontFamily: F.med, marginTop: 3 }}>{label}</Text>
    </Pressable>
  );

  if (exact) {
    // Every paragraph is a real (keyboard-less) text field, so Android's own long-press word pick and drag handles
    // do the selecting. Our pill floats over the chosen words.
    const lineAt = (idx: number) => {
      let n = 0;
      for (let i = 0; i < lines.length; i++) {
        n += lines[i].text.length;
        if (idx < n) return { l: lines[i], frac: Math.max(0, (idx - (n - lines[i].text.length)) / Math.max(1, lines[i].text.length)) };
      }
      const l = lines[lines.length - 1];
      return l ? { l, frac: 0 } : null;
    };
    if (!live && !rng) {
      return (
        <View style={{ marginTop: -PILL_H, paddingTop: PILL_H }}>
          <Text onPress={onTap} style={[textStyle, { backgroundColor: tint ? tint + '30' : 'transparent' }]}>{text}</Text>
        </View>
      );
    }
    const at = rng ? lineAt(rng[0]) : null;
    const pw = 6 * 50 + 16;
    const pLeft = at ? Math.min(Math.max(0, at.l.x + at.frac * at.l.width - pw / 2), Math.max(0, width - pw)) : 0;
    const pTop = at ? Math.max(0, PILL_H + at.l.y - 58) : 0;
    return (
      <View style={{ marginTop: -PILL_H, paddingTop: PILL_H }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {rng ? (
          <Text onTextLayout={(e) => setLines(e.nativeEvent.lines as any)} style={[textStyle, { position: 'absolute', left: 0, right: 0, top: PILL_H, opacity: 0, pointerEvents: "none" } as any]}>{text}</Text>
        ) : null}
        <TextInput
          ref={input}
          multiline
          value={text}
          onChangeText={() => {}}
          showSoftInputOnFocus={false}
          contextMenuHidden
          caretHidden
          scrollEnabled={false}
          selectionColor={th.accent + '88'}
          onTouchStart={(e) => { touch.current = { t: Date.now(), x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; }}
          onTouchEnd={(e) => {
            const d = touch.current;
            if (d && Date.now() - d.t < 260 && Math.abs(e.nativeEvent.pageX - d.x) < 10 && Math.abs(e.nativeEvent.pageY - d.y) < 10) onTap();
          }}
          onSelectionChange={(e) => {
            const { start, end } = e.nativeEvent.selection;
            const lo = Math.min(start, end); const hi = Math.max(start, end);
            const sel = text.slice(lo, hi).trim();
            if (clearTimer.current) { clearTimeout(clearTimer.current); clearTimer.current = null; }
            // Android briefly reports an empty selection while you lift your finger; only clear if it stays empty.
            if (!sel) { if (rng) clearTimer.current = setTimeout(() => { setRng(null); onSelect('', ''); }, 700); return; }
            setRng([lo, hi]);
            onSelect(sel, (sel.match(/^\S+/) ?? [''])[0].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
          }}
          style={[textStyle, { padding: 0, margin: 0, textAlignVertical: 'top', backgroundColor: tint ? tint + '30' : 'transparent' }]}
        />
        {rng && active ? (
          <View style={{ position: 'absolute', top: pTop, left: pLeft, height: 52, borderRadius: 26, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: th.sheet, borderWidth: 1, borderColor: th.ring, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 10 }}>
            {act('mark', <MarkerIcon color={th.head} size={20} />, 'Mark')}
            {act('meaning', <DictIcon color={th.head} size={20} />, 'Meaning')}
            {act('explain', <SparkleIcon color={th.head} size={20} />, 'Explain')}
            {act('copy', <CopyIcon color={th.head} size={20} />, 'Copy')}
            {act('listen', <HeadphonesIcon color={th.head} size={20} />, 'Listen')}
            {act('close', <CloseIcon color={th.muted} size={18} />, 'Done')}
          </View>
        ) : null}
      </View>
    );
  }

  if (!active) {
    return (
      <Text onPress={onTap} onLongPress={onLongPress} style={[textStyle, tint ? { backgroundColor: tint + '40' } : null]}>{text}</Text>
    );
  }

  // where the pill goes: above the first selected word, centered on the selection
  let pillLeft = 0; let pillTop = 0;
  if (range) {
    const a = rects.current[range[0]];
    let right = a ? a.x + a.width : 0; let left = a ? a.x : 0;
    for (let i = range[0]; i <= range[1]; i++) {
      const r = rects.current[i];
      if (r && a && Math.abs(r.y - a.y) < 4) { right = Math.max(right, r.x + r.width); left = Math.min(left, r.x); }
    }
    const pw = 6 * 50 + 16;
    pillLeft = Math.min(Math.max(0, (left + right) / 2 - pw / 2), Math.max(0, width - pw));
    pillTop = (a ? a.y : 0) + PILL_H - 56;
  }

  return (
    <View style={{ marginTop: -PILL_H, paddingTop: PILL_H }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View ref={wrap} collapsable={false} {...responder.panHandlers} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {words.map((w, i) => {
          const on = !!range && i >= range[0] && i <= range[1];
          return (
            <Text
              key={i}
              onLayout={(e) => { rects.current[i] = e.nativeEvent.layout; }}
              style={[textStyle, { backgroundColor: on ? th.accent + '66' : tint ? tint + '40' : 'transparent', marginBottom: 0 }]}
            >
              {w}
            </Text>
          );
        })}
      </View>
      {range && (
        <View
          style={{
            position: 'absolute', top: pillTop, left: pillLeft, height: 52, borderRadius: 26, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center',
            backgroundColor: th.sheet, borderWidth: 1, borderColor: th.ring, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 12,
          }}
        >
          {act('mark', <MarkerIcon color={th.head} size={20} />, 'Mark')}
          {act('meaning', <DictIcon color={th.head} size={20} />, 'Meaning')}
          {act('explain', <SparkleIcon color={th.head} size={20} />, 'Explain')}
          {act('copy', <CopyIcon color={th.head} size={20} />, 'Copy')}
          {act('listen', <HeadphonesIcon color={th.head} size={20} />, 'Listen')}
          {act('close', <CloseIcon color={th.muted} size={18} />, 'Done')}
        </View>
      )}
      {!range && (
        <Text style={{ color: th.muted, fontSize: 11, fontFamily: F.reg, marginTop: 4 }}>Touch a word, or drag across words, to select them</Text>
      )}
    </View>
  );
}
