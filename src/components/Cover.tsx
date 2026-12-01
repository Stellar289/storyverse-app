import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { HEADERS } from '../lib/net';
import { F } from '../theme';

type Props = { title: string; color: string; url?: string; w: number; h: number; radius?: number; font?: number };

// Book cover: the picture once it has loaded; until then (or if it never loads) a colored tile with the title.
export default function Cover({ title, color, url, w, h, radius = 8, font = 8 }: Props) {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(false), [url]);
  return (
    <View style={{ width: w, height: h, borderRadius: radius, backgroundColor: color, overflow: 'hidden', padding: 5, justifyContent: 'flex-end' }}>
      {!ok && <Text numberOfLines={4} style={{ color: '#fff', fontSize: font, fontFamily: F.semi }}>{title}</Text>}
      {url ? (
        <Image
          source={{ uri: url, headers: HEADERS }}
          resizeMode="cover"
          onLoad={() => setOk(true)}
          style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, opacity: ok ? 1 : 0 }}
        />
      ) : null}
    </View>
  );
}
