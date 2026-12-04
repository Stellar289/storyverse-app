import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, NewsIcon } from '../components/Icons';
import { Grad } from '../components/Grad';
import { NewsItem, loadNews } from '../lib/news';
import { F, useTheme } from '../theme';

const TOPICS = ['All', 'Books', 'Writing', 'Comics', 'Sci-Fi and Fantasy'];
const ago = (ms: number) => {
  const d = Math.max(0, Date.now() - ms) / 3600000;
  return d < 1 ? 'Just now' : d < 24 ? `${Math.floor(d)}h ago` : `${Math.floor(d / 24)}d ago`;
};

export default function News() {
  const t = useTheme();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<NewsItem[]>([]);
  const [fresh, setFresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState('All');

  const load = useCallback(async () => { setLoading(true); const r = await loadNews(); setItems(r.items); setFresh(r.fresh); setLoading(false); }, []);
  useEffect(() => { load(); }, [load]);

  const shown = items.filter((i) => topic === 'All' || i.topic === topic);
  const open = (u: string) => Linking.openURL(u).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
        <Pressable onPress={() => nav.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
        <Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi, flex: 1 }}>News</Text>
        <NewsIcon color={t.accent} size={24} />
      </View>
      <View style={{ height: 52 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, alignItems: 'center' }}>
          {TOPICS.map((k) => (
            <Pressable key={k} onPress={() => setTopic(k)} style={{ borderRadius: 18, overflow: 'hidden', marginTop: 10 }}>
              {k === topic ? <Grad diagonal={false} style={{ paddingVertical: 8, paddingHorizontal: 16 }}><Text style={{ color: t.accentText, fontFamily: F.semi, fontSize: 13 }}>{k}</Text></Grad>
                : <View style={{ paddingVertical: 8, paddingHorizontal: 16, backgroundColor: t.card2 }}><Text style={{ color: t.text, fontFamily: F.reg, fontSize: 13 }}>{k}</Text></View>}
            </Pressable>
          ))}
        </ScrollView>
      </View>
      {loading ? <ActivityIndicator color={t.accent} style={{ marginTop: 50 }} /> : (
        <FlatList
          data={shown}
          keyExtractor={(i) => i.link}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140, paddingTop: 6, gap: 14 }}
          onRefresh={load} refreshing={false}
          ListHeaderComponent={!fresh ? <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginBottom: 4 }}>Showing saved news. Connect to the internet for the latest.</Text> : null}
          ListEmptyComponent={<Text style={{ color: t.muted, textAlign: 'center', marginTop: 50, fontFamily: F.reg, marginHorizontal: 30 }}>No stories yet. The news list refreshes every few hours. Pull down to try again.</Text>}
          renderItem={({ item, index }) => (
            <Pressable onPress={() => open(item.link)} style={{ borderRadius: 22, backgroundColor: t.card, overflow: 'hidden', elevation: 2, shadowColor: '#10162F', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}>
              {index === 0 && item.image ? <Image source={{ uri: item.image }} resizeMode="cover" style={{ width: '100%', height: 170, backgroundColor: t.card2 }} /> : null}
              <View style={{ padding: 16, flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.link, fontSize: 11, letterSpacing: 0.8, fontFamily: F.semi }}>{item.source.toUpperCase()} · {ago(item.date)}</Text>
                  <Text numberOfLines={3} style={{ color: t.text, fontSize: 16, fontFamily: F.semi, marginTop: 5 }}>{item.title}</Text>
                  {item.snippet ? <Text numberOfLines={3} style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 6 }}>{item.snippet}</Text> : null}
                </View>
                {index !== 0 && item.image ? <Image source={{ uri: item.image }} resizeMode="cover" style={{ width: 84, height: 84, borderRadius: 14, backgroundColor: t.card2 }} /> : null}
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
