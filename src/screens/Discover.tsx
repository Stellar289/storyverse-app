import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import FocusCarousel, { CarouselItem } from '../components/FocusCarousel';
import { useTheme } from '../theme';

// Sample data. Real data will come from the local database and legal sources.
const trending: CarouselItem[] = [
  { id: '1', title: 'The Long Dusk', meta: 'Fantasy · 245 ch', tag: 'Novel', rating: '4.7 ★', color: '#B4452F' },
  { id: '2', title: 'Paper Cities', meta: 'Sci-Fi · 118 ch', tag: 'Novel', rating: '4.6 ★', color: '#2E5AA8' },
  { id: '3', title: 'Quiet Hours', meta: 'Drama · 34 ch', tag: 'Novel', rating: '4.8 ★', color: '#6B3A82' },
  { id: '4', title: 'Glass Harbor', meta: 'Mystery · 90 ch', tag: 'Comic', rating: '4.5 ★', color: '#1F6F6B' },
];

const continueReading: CarouselItem[] = [
  { id: 'a', title: 'Paper Cities', progress: 0.72, color: '#2E5AA8' },
  { id: 'b', title: 'Ninth Door', progress: 0.45, color: '#3A7D44' },
  { id: 'c', title: 'Quiet Hours', progress: 0.68, color: '#6B3A82' },
];

export default function Discover() {
  const t = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }}>
      <Text style={{ color: t.text, fontSize: 24, fontWeight: '600', margin: 20, marginTop: 60 }}>
        Story <Text style={{ color: t.link }}>Verse</Text>
      </Text>
      <FocusCarousel items={trending} />
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '600' }}>Continue Reading</Text>
      </View>
      <FocusCarousel items={continueReading} itemWidth={124} itemHeight={176} />
    </ScrollView>
  );
}
