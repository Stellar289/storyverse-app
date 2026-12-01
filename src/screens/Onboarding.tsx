import React, { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { GENRES } from '../lib/genres';
import { F, useTheme } from '../theme';

const COVERS: [string, string][] = [
  ['#B4452F', 'The Long Dusk'], ['#E8E1CF', 'Salt & Ember'], ['#2E5AA8', 'Paper Cities'],
  ['#D9A441', 'Northbound'], ['#6B3A82', 'Quiet Hours'], ['#1F6F6B', 'Glass Harbor'],
  ['#3A7D44', 'Ninth Door'], ['#8A2F4B', 'Wild Orchard'], ['#E8E1CF', 'Tidewater'],
  ['#2E5AA8', 'Last Lantern'], ['#B4452F', 'Ash Garden'], ['#D9A441', 'Blue Hour'],
];
const LIGHT_TEXT = new Set(['#E8E1CF', '#D9A441']);

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const PAGES = [
  { title: 'Read every story,\nright inside the app', body: 'Novels, comics and more. Download once, read offline anywhere.', tilt: -13, skip: 'Skip' },
  { title: 'Download once,\nread anywhere', body: 'Save books to your phone and keep reading without a connection.', tilt: 13, skip: 'Skip' },
];

export default function Onboarding({ onDone }: { onDone: (genres: string[]) => void }) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);

  const dots = (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: i === page ? 18 : 5, height: 5, borderRadius: 3, backgroundColor: i === page ? t.accent : t.border }} />
      ))}
    </View>
  );

  if (page === 2) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 70, paddingHorizontal: 28 }}>
        {dots}
        <Text style={{ color: t.text, fontSize: 30, lineHeight: 36, fontFamily: F.semi, marginTop: 28, marginBottom: 8 }}>What do you love to read?</Text>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21, fontFamily: F.reg, marginBottom: 28 }}>
          Pick a few genres and we will tune your recommendations. You can change this later.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {GENRES.map((g) => {
            const on = picked.includes(g.name);
            return (
              <Pressable key={g.name} onPress={() => setPicked(on ? picked.filter((x) => x !== g.name) : [...picked, g.name])}
                style={{ paddingVertical: 11, paddingHorizontal: 18, borderRadius: 22, backgroundColor: on ? t.accent : t.card2 }}>
                <Text style={{ fontSize: 14, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{g.name}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ position: 'absolute', left: 28, right: 28, bottom: 40 }}>
          <Pressable onPress={() => onDone(picked)} style={{ height: 56, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>Start reading</Text>
          </Pressable>
          <Pressable onPress={() => onDone([])}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.reg, textAlign: 'center', marginTop: 16 }}>Skip for now</Text></Pressable>
        </View>
      </View>
    );
  }

  const pg = PAGES[page];
  const cols = [0, 1, 2, 3].map((c) => COVERS.slice(c * 3, c * 3 + 3));
  const offsets = page === 0 ? [-40, 20, -80, 0] : [10, -50, 30, -20];
  const top = Math.min(560, height * 0.66);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -100, top: -85, width: 560, flexDirection: 'row', gap: 14, transform: [{ rotate: `${pg.tilt}deg` }] }}>
        {cols.map((col, ci) => (
          <View key={ci} style={{ flex: 1, gap: 14, marginTop: offsets[ci] }}>
            {col.map(([color, title]) => (
              <View key={title} style={{ height: 150, borderRadius: 14, backgroundColor: color, padding: 12, justifyContent: 'flex-end' }}>
                <Text style={{ color: LIGHT_TEXT.has(color) ? '#0A1830' : '#fff', fontSize: 15, fontFamily: F.semi }}>{title}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      {/* fade from the covers into the page color */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: top - 310, height: 310 }} pointerEvents="none">
        {Array.from({ length: 14 }).map((_, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: rgba(t.bg.length === 7 ? t.bg : '#0A1830', Math.min(1, (i / 11) ** 1.2)) }} />
        ))}
      </View>
      <View style={{ position: 'absolute', left: 32, right: 32, top, alignItems: 'center', width: width - 64 }}>
        <Text style={{ color: t.text, fontSize: 27, lineHeight: 34, fontFamily: F.semi, textAlign: 'center' }}>{pg.title}</Text>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21, fontFamily: F.reg, textAlign: 'center', marginTop: 12 }}>{pg.body}</Text>
        <View style={{ marginTop: 20 }}>{dots}</View>
        <Pressable onPress={() => setPage(page + 1)} style={{ marginTop: 24, width: 60, height: 60, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.accentText, fontSize: 26 }}>→</Text>
        </Pressable>
        <Pressable onPress={() => setPage(2)}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.reg, marginTop: 18 }}>{pg.skip}</Text></Pressable>
      </View>
    </View>
  );
}
