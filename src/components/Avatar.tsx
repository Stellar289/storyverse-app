import React from 'react';
import { Image, Text, View } from 'react-native';
import { Grad } from './Grad';
import { F, useTheme } from '../theme';

// Round picture: the photo when there is one, otherwise the first letter on the theme gradient.
export default function Avatar({ uri, name, size = 44 }: { uri?: string; name: string; size?: number }) {
  const t = useTheme();
  const r = size / 2;
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: r, backgroundColor: t.card2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden' }}>
      <Grad style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.accentText, fontSize: size * 0.42, fontFamily: F.semi }}>{(name || '?').trim().charAt(0).toUpperCase()}</Text>
      </Grad>
    </View>
  );
}
