import React from 'react';
import { Image, Text, View } from 'react-native';
import { F } from '../theme';

type Props = { title: string; color: string; url?: string; w: number; h: number; radius?: number; font?: number };

// Book cover: the picture when there is one, otherwise a colored tile with the title.
export default function Cover({ title, color, url, w, h, radius = 8, font = 8 }: Props) {
  return (
    <View style={{ width: w, height: h, borderRadius: radius, backgroundColor: color, overflow: 'hidden', padding: 5, justifyContent: 'flex-end' }}>
      {url ? (
        <Image source={{ uri: url }} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} />
      ) : (
        <Text numberOfLines={4} style={{ color: '#fff', fontSize: font, fontFamily: F.semi }}>{title}</Text>
      )}
    </View>
  );
}
