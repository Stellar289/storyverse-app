import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  SharedValue,
} from 'react-native-reanimated';
import { HEADERS } from '../lib/net';
import { useTheme } from '../theme';

export type CarouselItem = {
  id: string;
  title: string;
  meta?: string;
  tag?: string;
  rating?: string;
  progress?: number; // 0 to 1, shows a progress bar when set
  color: string;
  image?: string; // cover picture; hides the title text because covers carry their own
};

type Props = {
  items: CarouselItem[];
  itemWidth?: number;
  itemHeight?: number;
  gap?: number;
  onPress?: (item: CarouselItem) => void;
};

const AnimatedFlatList = Animated.FlatList<CarouselItem>;

function Card({
  item, index, scrollX, step, w, h, onPress,
}: {
  item: CarouselItem; index: number; scrollX: SharedValue<number>;
  step: number; w: number; h: number; onPress?: (item: CarouselItem) => void;
}) {
  const t = useTheme();
  const [loaded, setLoaded] = useState(false);
  const input = [(index - 1) * step, index * step, (index + 1) * step];

  // Centered card grows and stays bright; neighbors shrink and fade.
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(scrollX.value, input, [0.84, 1.06, 0.84], Extrapolation.CLAMP) }],
    opacity: interpolate(scrollX.value, input, [0.45, 1, 0.45], Extrapolation.CLAMP),
  }));

  // Soft glow in the card's own color, strongest on the active card.
  const glowStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(scrollX.value, input, [0.1, 0.22, 0.1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View style={[{ width: w, height: h }, cardStyle]}>
      <Pressable style={{ flex: 1 }} onPress={() => onPress?.(item)}>
      <Animated.View
        style={[{
          flex: 1, borderRadius: 18, backgroundColor: item.color, padding: 12,
          justifyContent: 'space-between',
          overflow: 'hidden', elevation: 6, shadowColor: '#10162F', shadowRadius: 12, shadowOffset: { width: 0, height: 5 },
        }, glowStyle]}
      >
        {item.image ? (
          <Image source={{ uri: item.image, headers: HEADERS }} resizeMode="cover" onLoad={() => setLoaded(true)} style={StyleSheet.absoluteFill} />
        ) : null}
        {(item.tag || item.rating) && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: '#fff', fontSize: 11 }}>{item.tag}</Text>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>{item.rating}</Text>
          </View>
        )}
        <View style={{ marginTop: 'auto' }}>
          {!(item.image && loaded) && <Text numberOfLines={5} style={{ color: '#fff', fontSize: w < 150 ? 15 : 19, fontWeight: '600' }}>{item.title}</Text>}
          {!(item.image && loaded) && item.meta ? <Text style={{ color: '#fff', fontSize: 12, marginTop: 4 }}>{item.meta}</Text> : null}
          {item.progress !== undefined && (
            <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 8 }}>
              <View style={{ width: `${item.progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: t.accent }} />
            </View>
          )}
        </View>
      </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export default function FocusCarousel({
  items, itemWidth = 176, itemHeight = 256, gap = 14, onPress,
}: Props) {
  const { width } = useWindowDimensions();
  const scrollX = useSharedValue(0);
  const step = itemWidth + gap;
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
  });

  return (
    <AnimatedFlatList
      data={items}
      horizontal
      keyExtractor={(i) => i.id}
      showsHorizontalScrollIndicator={false}
      snapToInterval={step}
      decelerationRate="fast"
      onScroll={onScroll}
      scrollEventThrottle={16}
      // Padding lets the first and last card reach the center.
      contentContainerStyle={{
        paddingHorizontal: (width - itemWidth) / 2,
        paddingVertical: 30,
        gap,
      }}
      renderItem={({ item, index }) => (
        <Card item={item} index={index} scrollX={scrollX} step={step} w={itemWidth} h={itemHeight} onPress={onPress} />
      )}
    />
  );
}
