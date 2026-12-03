import React, { useEffect, useState } from 'react';
import { Keyboard, LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { ComicsIcon, CreateIcon, ExploreIcon, HomeIcon, LibraryIcon, ProfileIcon } from './Icons';
import { Grad } from './Grad';
import { F, useTheme } from '../theme';

const ICONS: Record<string, (p: { color: string; size?: number; active?: boolean }) => React.ReactElement> = {
  Home: HomeIcon, Explore: ExploreIcon, Library: LibraryIcon, Create: CreateIcon, Profile: ProfileIcon, Comics: ComicsIcon,
};
const LABELS: Record<string, string> = { Home: 'Home', Explore: 'Explore', Library: 'Library', Create: 'Create', Profile: 'Profile', Comics: 'Comics' };

const ITEM = 50; // width of a resting item
const H = 56;

function Item({ name, focused, color, activeColor, width, onPress, onLong }: {
  name: string; focused: boolean; color: string; activeColor: string; width: number; onPress: () => void; onLong: () => void;
}) {
  const f = useSharedValue(focused ? 1 : 0);
  useEffect(() => { f.value = withSpring(focused ? 1 : 0, { damping: 17, stiffness: 190, mass: 0.9 }); }, [focused, f]);
  const box = useAnimatedStyle(() => ({ width: interpolate(f.value, [0, 1], [ITEM, width]) }));
  const label = useAnimatedStyle(() => ({ opacity: interpolate(f.value, [0, 0.6, 1], [0, 0, 1]), transform: [{ translateX: interpolate(f.value, [0, 1], [-8, 0]) }] }));
  const pill = useAnimatedStyle(() => ({ opacity: f.value, transform: [{ scale: interpolate(f.value, [0, 1], [0.7, 1]) }] }));
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(f.value, [0, 0.5, 1], [1, 1.14, 1]) }] }));
  const Icon = ICONS[name] || HomeIcon;
  return (
    <Pressable onPress={onPress} onLongPress={onLong} accessibilityRole="button" accessibilityLabel={LABELS[name] || name} accessibilityState={{ selected: focused }}>
      <Animated.View style={[{ height: H - 12, borderRadius: (H - 12) / 2, overflow: 'hidden', justifyContent: 'center' }, box]}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, pill]}>
          <Grad diagonal={false} style={{ flex: 1 }} />
        </Animated.View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 0 }}>
          <Animated.View style={icon}>
            <Icon color={focused ? activeColor : color} size={23} active={focused} />
          </Animated.View>
          <Animated.View style={label}>
            {focused && <Text numberOfLines={1} style={{ color: activeColor, fontFamily: F.semi, fontSize: 13, marginLeft: 7 }}>{LABELS[name] || name}</Text>}
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

// Floating rounded tab bar. The selected item grows into a gradient pill with its name.
export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  const n = state.routes.length;
  const inner = Math.max(0, w - 16);
  const activeW = Math.max(ITEM + 40, inner - (n - 1) * ITEM - (n - 1) * 4);
  const dark = t.mode === 'dark';
  if (kb) return null;
  // Soft halo built from a few stacked rounded layers: a glow in dark mode, a gentle shadow in light mode.
  const halo = Array.from({ length: 7 }).map((_, i) => {
    const grow = (i + 1) * 3;
    const alpha = dark ? 0.045 : 0.035;
    return (
      <View
        key={i}
        pointerEvents="none"
        style={{
          position: 'absolute', left: -grow, right: -grow, top: -grow + (dark ? 0 : 5), bottom: -grow - (dark ? 0 : 5),
          borderRadius: H / 2 + grow, backgroundColor: dark ? t.grad[0] : '#1B2A4A', opacity: alpha * (1 + (6 - i) * 0.35),
        }}
      />
    );
  });
  return (
    <View pointerEvents="box-none" style={{ backgroundColor: 'transparent', paddingHorizontal: 22, paddingTop: 22, paddingBottom: Math.max(insets.bottom, 8) + 10 }}>
      <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
        {halo}
        <View
          style={{
            height: H, borderRadius: H / 2, backgroundColor: dark ? '#15151C' : '#FFFFFF', borderWidth: 1, borderColor: dark ? '#2A2A3A' : '#E4ECF8',
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8,
          }}
        >
          {w > 0 && state.routes.map((route, i) => {
            const focused = state.index === i;
            const onPress = () => {
              const ev = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !ev.defaultPrevented) { Haptics.selectionAsync().catch(() => {}); navigation.navigate(route.name as never); }
            };
            const onLong = () => navigation.emit({ type: 'tabLongPress', target: route.key });
            return (
              <Item key={route.key} name={route.name} focused={focused} color={t.muted} activeColor={t.accentText}
                width={activeW} onPress={onPress} onLong={onLong} />
            );
          })}
        </View>
      </View>
    </View>
  );
}
