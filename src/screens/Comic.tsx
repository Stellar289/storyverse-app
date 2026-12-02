import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Image, Pressable, StatusBar, Text, View, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { comicPages } from '../lib/comics';
import { loadBooks, updateBook } from '../lib/store';
import { RootParams } from '../navTypes';
import { F } from '../theme';

export default function Comic({ route, navigation }: NativeStackScreenProps<RootParams, 'Comic'>) {
  const { id } = route.params;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [pages, setPages] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [idx, setIdx] = useState(0);
  const [chrome, setChrome] = useState(true);
  const list = useRef<FlatList<string>>(null);
  const start = useRef(0);

  useEffect(() => {
    (async () => {
      const b = (await loadBooks()).find((x) => x.id === id);
      if (!b) { navigation.goBack(); return; }
      setTitle(b.title);
      start.current = Math.min(b.chapter, Math.max(0, (b.comicPages ?? 1) - 1));
      setIdx(start.current);
      setPages(await comicPages(id));
    })();
  }, [id, navigation]);

  const onEnd = (x: number) => {
    const i = Math.round(x / width);
    if (i === idx) return;
    setIdx(i);
    updateBook(id, { chapter: i, scroll: 0, lastReadAt: Date.now(), ...(i >= pages.length - 1 ? { finished: true } : {}) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      {pages.length > 0 && (
        <FlatList
          ref={list} data={pages} horizontal pagingEnabled keyExtractor={(p) => p} showsHorizontalScrollIndicator={false}
          initialScrollIndex={start.current} getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          windowSize={3} maxToRenderPerBatch={2} initialNumToRender={2}
          onMomentumScrollEnd={(e) => onEnd(e.nativeEvent.contentOffset.x)}
          renderItem={({ item }) => (
            <Pressable onPress={() => setChrome((c) => !c)} style={{ width, height }}>
              <Image source={{ uri: item }} resizeMode="contain" style={{ width, height }} />
            </Pressable>
          )}
        />
      )}
      {chrome && (
        <>
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + 10, paddingBottom: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(0,0,0,0.65)' }}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color="#fff" /></Pressable>
            <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 15, fontFamily: F.med }}>{title}</Text>
          </View>
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: insets.bottom + 14, paddingTop: 12, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.65)' }}>
            <Text style={{ color: '#fff', fontSize: 13, fontFamily: F.reg }}>Page {idx + 1} of {pages.length}</Text>
          </View>
        </>
      )}
    </View>
  );
}
