import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Genre } from '../lib/genres';
import { F, useTheme } from '../theme';

type Props = { genre: Genre; onPress: () => void; selected?: boolean; half?: boolean };

// A genre banner: the picture when there is one, otherwise a colored tile.
export default function GenreCard({ genre, onPress, selected, half }: Props) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ width: half ? '48%' : '100%' }}>
      <View style={{ borderRadius: 34, overflow: 'hidden', backgroundColor: genre.color, aspectRatio: 2.6 }}>
        {genre.image ? <Image source={genre.image} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: undefined, height: undefined }} /> : null}
        <LinearGradient colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.5)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}>
          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 16, fontFamily: F.semi, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }}>{genre.name}</Text>
        </View>
        {selected && (
          <>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 34, borderWidth: 3, borderColor: t.accent }} />
            <View style={{ position: 'absolute', right: 12, top: '50%', marginTop: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>✓</Text>
            </View>
          </>
        )}
      </View>
    </Pressable>
  );
}
