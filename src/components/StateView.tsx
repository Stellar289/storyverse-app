import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { F, useTheme } from '../theme';

export function Loading() {
  const t = useTheme();
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={t.accent} /></View>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTheme();
  return (
    <View style={{ margin: 20, padding: 20, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' }}>
      <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med, textAlign: 'center' }}>{message}</Text>
      <Pressable onPress={onRetry} style={{ marginTop: 14, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 14, backgroundColor: t.accent }}>
        <Text style={{ color: t.accentText, fontFamily: F.semi }}>Try again</Text>
      </Pressable>
    </View>
  );
}
