import React, { useEffect } from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { F, useTheme } from '../theme';

// Theme gradient background (light blue to slightly dimmer blue, or whichever color theme is chosen).
export function Grad({ style, children, colors, diagonal = true }: {
  style?: StyleProp<ViewStyle>; children?: React.ReactNode; colors?: [string, string]; diagonal?: boolean;
}) {
  const t = useTheme();
  return (
    <LinearGradient colors={colors || t.grad} start={{ x: 0, y: 0 }} end={diagonal ? { x: 1, y: 1 } : { x: 1, y: 0 }} style={style}>
      {children}
    </LinearGradient>
  );
}

// Gradient pill button.
export function GradButton({ label, onPress, icon, small, style }: {
  label: string; onPress: () => void; icon?: React.ReactNode; small?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={[{ alignSelf: 'flex-start', borderRadius: 24, overflow: 'hidden' }, style]}>
      <Grad diagonal={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: small ? 9 : 13, paddingHorizontal: small ? 16 : 24 }}>
        {icon}
        <Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: small ? 13 : 15 }}>{label}</Text>
      </Grad>
    </Pressable>
  );
}

// Progress bar with a gradient fill, a glow and a smooth fill animation.
export function GlowBar({ progress, height = 10, grad, track }: { progress: number; height?: number; grad?: [string, string]; track?: string }) {
  const t = useTheme();
  const p = Math.min(1, Math.max(0, progress || 0));
  const v = useSharedValue(0);
  useEffect(() => { v.value = withTiming(p, { duration: 700, easing: Easing.out(Easing.cubic) }); }, [p, v]);
  const st = useAnimatedStyle(() => ({ width: `${Math.max(v.value * 100, v.value > 0 ? 3 : 0)}%` }));
  const colors = grad || t.grad;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track || t.border, justifyContent: 'center' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, shadowColor: colors[0], shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 }, st]}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: height / 2 }} />
      </Animated.View>
    </View>
  );
}
