import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Genre } from '../lib/genres';
import { F } from '../theme';

type Props = { genre: Genre; onPress: () => void; selected?: boolean; half?: boolean };

// A genre banner: the picture when there is one, otherwise a colored tile.
export default function GenreCard({ genre, onPress, selected, half }: Props) {
  const src = genre.image ? Image.resolveAssetSource(genre.image) : null;
  const ratio = src ? src.width / src.height : 3;
  return (
    <Pressable onPress={onPress} style={{ width: half ? '48%' : '100%' }}>
      <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: selected ? '#F4A857' : 'transparent', backgroundColor: genre.color, aspectRatio: src ? ratio : 2.6, justifyContent: 'flex-end', padding: 12 }}>
        {genre.image ? (
          <Image source={genre.image} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
        ) : (
          <Text style={{ color: '#fff', fontSize: 15, fontFamily: F.semi }}>{genre.name}</Text>
        )}
        {selected && (
          <View style={{ position: 'absolute', right: 10, top: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: '#F4A857', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#0A1830', fontSize: 15, fontFamily: F.semi }}>✓</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}
