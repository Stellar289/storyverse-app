import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Genre } from '../lib/genres';
import { F, useTheme } from '../theme';

type Props = { genre: Genre; onPress: () => void; selected?: boolean; half?: boolean };

// A genre banner: the picture when there is one, otherwise a colored tile.
export default function GenreCard({ genre, onPress, selected, half }: Props) {
  const t = useTheme();
  const src = genre.image ? Image.resolveAssetSource(genre.image) : null;
  const ratio = src ? src.width / src.height : 2.6;
  return (
    <Pressable onPress={onPress} style={{ width: half ? '48%' : '100%' }}>
      <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: genre.color }}>
        {genre.image ? (
          <Image source={genre.image} resizeMode="cover" style={{ width: '100%', aspectRatio: ratio }} />
        ) : (
          <View style={{ aspectRatio: ratio, padding: 14, justifyContent: 'flex-end' }}>
            <Text style={{ color: '#fff', fontSize: 15, fontFamily: F.semi }}>{genre.name}</Text>
          </View>
        )}
        {selected && (
          <>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 20, borderWidth: 3, borderColor: t.accent }} />
            <View style={{ position: 'absolute', right: 10, top: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>✓</Text>
            </View>
          </>
        )}
      </View>
    </Pressable>
  );
}
