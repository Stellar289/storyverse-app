import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { authorPhoto } from '../lib/authors';
import { F } from '../theme';

// The author's picture when one can be found, otherwise their initials.
export default function AuthorAvatar({ name, size = 68, color }: { name: string; size?: number; color: string }) {
  const [uri, setUri] = useState('');
  useEffect(() => {
    let live = true;
    authorPhoto(name).then((u) => { if (live) setUri(u); }).catch(() => {});
    return () => { live = false; };
  }, [name]);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Text style={{ color: '#fff', fontSize: size * 0.32, fontFamily: F.semi }}>{name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</Text>
      {uri ? <Image source={{ uri }} resizeMode="cover" onError={() => setUri('')} style={{ position: 'absolute', left: 0, top: 0, width: size, height: size }} /> : null}
    </View>
  );
}
