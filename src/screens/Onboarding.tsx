import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, FadeInDown, FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { IMAGE_GENRES } from '../lib/genres';
import GenreCard from '../components/GenreCard';
import Cover from '../components/Cover';
import { LinearGradient } from 'expo-linear-gradient';
import { mirrorCover } from '../lib/catalog';
import { F, useTheme } from '../theme';

type Tile = [number, string, string, string]; // Gutenberg id, title, author, fallback color
const COVERS: Tile[] = [
  [1342, 'Pride and Prejudice', 'Jane Austen', '#B4452F'], [84, 'Frankenstein', 'Mary Shelley', '#2E5AA8'], [2701, 'Moby Dick', 'Herman Melville', '#1F6F6B'],
  [11, "Alice's Adventures", 'Lewis Carroll', '#6B3A82'], [1661, 'Sherlock Holmes', 'Arthur Conan Doyle', '#3A7D44'], [345, 'Dracula', 'Bram Stoker', '#8A2F4B'],
  [1513, 'Romeo and Juliet', 'William Shakespeare', '#D9A441'], [98, 'A Tale of Two Cities', 'Charles Dickens', '#2E5AA8'], [174, 'Dorian Gray', 'Oscar Wilde', '#B4452F'],
  [1400, 'Great Expectations', 'Charles Dickens', '#1F6F6B'], [2554, 'Crime and Punishment', 'Dostoevsky', '#6B3A82'], [74, 'Tom Sawyer', 'Mark Twain', '#3A7D44'],
];

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const PAGES = [
  { title: 'Read every story,\nright inside the app', body: 'Novels, comics and more. Download once, read offline anywhere.', tilt: -13 },
  { title: 'Download once,\nread anywhere', body: 'Save books to your phone and keep reading without a connection.', tilt: 13 },
];

// One column of covers that drifts slowly up and down.
function Column({ tiles, dir, duration, offset }: { tiles: Tile[]; dir: 1 | -1; duration: number; offset: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withTiming(dir * 90, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [y, dir, duration]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={[{ flex: 1, gap: 14, marginTop: offset }, style]}>
      {tiles.map(([id, title, author, color]) => (
        <Cover key={id} title={title} author={author} color={color} url={mirrorCover(id)} w={118} h={168} radius={14} />
      ))}
    </Animated.View>
  );
}

function Dot({ active, on, off }: { active: boolean; on: string; off: string }) {
  const w = useSharedValue(active ? 18 : 5);
  useEffect(() => { w.value = withTiming(active ? 18 : 5, { duration: 350 }); }, [active, w]);
  const style = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: active ? on : off }, style]} />;
}

function PulseButton({ onPress, bg, fg }: { onPress: () => void; bg: string; fg: string }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withSequence(withTiming(1.08, { duration: 700 }), withTiming(1, { duration: 700 })), -1, false);
  }, [s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={style}>
      <Pressable onPress={onPress} style={{ width: 60, height: 60, borderRadius: 18, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: fg, fontSize: 26 }}>→</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function Onboarding({ onDone }: { onDone: (genres: string[]) => void }) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);

  const rot = useSharedValue(-13);
  useEffect(() => {
    rot.value = withTiming(page === 1 ? 13 : -13, { duration: 900, easing: Easing.inOut(Easing.cubic) });
  }, [page, rot]);
  const tilt = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));

  const dots = (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[0, 1, 2].map((i) => <Dot key={i} active={i === page} on={t.accent} off={t.border} />)}
    </View>
  );

  if (page === 2) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 70, paddingHorizontal: 28 }}>
        {dots}
        <Animated.Text entering={FadeInDown.duration(500)} style={{ color: t.text, fontSize: 30, lineHeight: 36, fontFamily: F.semi, marginTop: 28, marginBottom: 8 }}>
          What do you love to read?
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(120).duration(500)} style={{ color: t.muted, fontSize: 14, lineHeight: 21, fontFamily: F.reg, marginBottom: 24 }}>
          Pick a few genres and we will tune your recommendations. You can change this later.
        </Animated.Text>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, paddingBottom: 170 }}>
          {IMAGE_GENRES.map((g, i) => {
            const on = picked.includes(g.name);
            return (
              <Animated.View key={g.name} style={{ width: '48%' }} entering={FadeInDown.delay(250 + i * 70).duration(450)}>
                <GenreCard genre={g} width="100%" selected={on} onPress={() => setPicked(on ? picked.filter((x) => x !== g.name) : [...picked, g.name])} />
              </Animated.View>
            );
          })}
        </ScrollView>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 28, paddingTop: 16, paddingBottom: 40, backgroundColor: t.bg }}>
          <Pressable onPress={() => onDone(picked)} style={{ height: 56, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.accentText, fontSize: 16, fontFamily: F.semi }}>{picked.length ? `Start reading · ${picked.length} picked` : 'Start reading'}</Text>
          </Pressable>
          <Pressable onPress={() => onDone([])}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.reg, textAlign: 'center', marginTop: 16 }}>Skip for now</Text></Pressable>
        </View>
      </View>
    );
  }

  const pg = PAGES[page];
  const cols = [0, 1, 2, 3].map((c) => COVERS.slice(c * 3, c * 3 + 3));
  const offsets = [-40, 20, -80, 0];
  const top = Math.min(560, height * 0.66);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: -100, top: -85, width: 560, flexDirection: 'row', gap: 14 }, tilt]}>
        {cols.map((col, ci) => (
          <Column key={ci} tiles={col} dir={ci % 2 === 0 ? 1 : -1} duration={7000 + ci * 1400} offset={offsets[ci]} />
        ))}
      </Animated.View>
      {/* fade from the covers into the page color */}
      <LinearGradient
        pointerEvents="none"
        colors={[rgba(t.bg, 0), rgba(t.bg, 0.55), rgba(t.bg, 0.92), t.bg]}
        locations={[0, 0.45, 0.8, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: top - 330, height: 332 }}
      />
      <View style={{ position: 'absolute', left: 0, right: 0, top: top + 1, bottom: 0, backgroundColor: t.bg }} pointerEvents="none" />
      <View style={{ position: 'absolute', left: 32, right: 32, top: top - 62, alignItems: 'center', width: width - 64 }}>
        {page === 0 && (
          <Animated.Image
            entering={ZoomIn.delay(150).springify().damping(12)}
            source={t.mode === 'dark' ? require('../../assets/brand/logo-white.png') : require('../../assets/brand/logo-black.png')}
            style={{ width: 100, height: 73, marginBottom: 10 }}
          />
        )}
        <Animated.View key={page} entering={FadeInDown.duration(600)} style={{ alignItems: 'center' }}>
          <Text style={{ color: t.text, fontSize: 27, lineHeight: 34, fontFamily: F.semi, textAlign: 'center' }}>{pg.title}</Text>
          <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21, fontFamily: F.reg, textAlign: 'center', marginTop: 12 }}>{pg.body}</Text>
        </Animated.View>
        <View style={{ marginTop: 20 }}>{dots}</View>
        <Animated.View entering={FadeIn.delay(500)} style={{ marginTop: 22, alignItems: 'center' }}>
          <PulseButton onPress={() => setPage(page + 1)} bg={t.accent} fg={t.accentText} />
          <Pressable onPress={() => setPage(2)}><Text style={{ color: t.link, fontSize: 14, fontFamily: F.reg, marginTop: 18 }}>Skip</Text></Pressable>
        </Animated.View>
      </View>
    </View>
  );
}
