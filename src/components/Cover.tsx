import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { HEADERS } from '../lib/net';

type Props = { title: string; author?: string; color: string; url?: string; w: number; h: number; radius?: number; font?: number };

// Book cover. The app draws its own cover (so every book looks good, with or without a connection)
// and puts the publisher picture on top when one loads.
export default function Cover({ title, author, color, url, w, h, radius = 8 }: Props) {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(false), [url]);
  const big = Math.max(8, Math.round(w * 0.125));
  const small = Math.max(6, Math.round(w * 0.07));
  return (
    <View style={{ width: w, height: h, borderRadius: radius, backgroundColor: color, overflow: 'hidden' }}>
      {/* soft shapes */}
      <View style={{ position: 'absolute', width: w * 1.1, height: w * 1.1, borderRadius: w, backgroundColor: 'rgba(255,255,255,0.08)', right: -w * 0.45, top: -w * 0.35 }} />
      <View style={{ position: 'absolute', width: w * 0.9, height: w * 0.9, borderRadius: w, backgroundColor: 'rgba(0,0,0,0.12)', left: -w * 0.4, bottom: -w * 0.3 }} />
      {!ok && (
        <View style={{ flex: 1, margin: Math.max(4, w * 0.07), borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: Math.max(2, radius - 3), padding: Math.max(4, w * 0.08), justifyContent: 'space-between' }}>
          <Text numberOfLines={5} style={{ color: '#fff', fontSize: big, lineHeight: big * 1.2, fontFamily: 'Literata_500Medium' }}>{title}</Text>
          {author ? <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,0.8)', fontSize: small, letterSpacing: 1, textTransform: 'uppercase', fontFamily: 'Rubik_500Medium' }}>{author}</Text> : null}
        </View>
      )}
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
