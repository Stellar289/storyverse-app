import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Cover from './Cover';
import { GBook, authorName, colorFor, compact, coverUrl, shortTitle } from '../lib/gutenberg';
import { F, useTheme } from '../theme';

export default function BookRow({ book, onPress }: { book: GBook; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, height: 84 }}>
      <Cover title={shortTitle(book.title)} author={authorName(book)} color={colorFor(book.id)} url={coverUrl(book)} w={50} h={70} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{shortTitle(book.title)}</Text>
        <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 3 }}>
          {authorName(book)} · {compact(book.download_count)} reads
        </Text>
      </View>
    </Pressable>
  );
}
