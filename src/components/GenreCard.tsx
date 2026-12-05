import FillImage from './FillImage';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Genre } from '../lib/genres';
import { F, useTheme } from '../theme';

type Props = { genre: Genre; onPress: () => void; selected?: boolean; half?: boolean; width?: number | string };

// A genre banner: the picture when there is one, otherwise a colored tile.
export default function GenreCard({ genre, onPress, selected, half, width }: Props) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ width: (width ?? (half ? '48%' : '100%')) as any }}>
      <View style={{ borderRadius: 40, overflow: 'hidden', backgroundColor: genre.color, aspectRatio: 2.9 }}>
        {genre.image ? <FillImage source={genre.image} /> : null}
        <LinearGradient colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.5)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}>
          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 15, fontFamily: F.semi, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }}>{genre.name}</Text>
        </View>
        {selected && (
          <>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 40, borderWidth: 3, borderColor: t.accent }} />
            <View style={{ position: 'absolute', right: 10, top: '50%', marginTop: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>✓</Text>
            </View>
          </>
        )}
      </View>
    </Pressable>
  );
}
