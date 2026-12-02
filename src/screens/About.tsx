import React from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { APP_VERSION } from '../lib/settings';
import { RootParams } from '../navTypes';
import { F, useTheme } from '../theme';

const ITEMS: [string, string, string?][] = [
  ['Free books', 'Free books come from Project Gutenberg, a library of public-domain works. Story Verse only offers free books from legal sources. It never sources, copies or shares pirated or unauthorized books.', 'https://www.gutenberg.org'],
  ['Definitions', 'Word definitions come from the Free Dictionary API.', 'https://dictionaryapi.dev'],
  ['Open source', 'Built with Expo, React Native, JSZip and other open-source software, each under its own license.', 'https://github.com/Stellar289/storyverse-app'],
  ['Fonts', 'Rubik and Literata, both under the SIL Open Font License.'],
  ['Your data', 'Your books, stories, notes and settings are stored only on this phone. Nothing is uploaded. If you turn on the optional AI helper, the text you ask about is sent to the service you chose.'],
];

export default function About({ navigation }: NativeStackScreenProps<RootParams, 'About'>) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}><BackIcon color={t.text} /></Pressable>
          <Text style={{ color: t.text, fontSize: 24, fontFamily: F.semi }}>About</Text>
        </View>
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Image source={require('../../assets/brand/adaptive-foreground.png')} style={{ width: 84, height: 84 }} />
          <Text style={{ color: t.text, fontSize: 22, fontFamily: F.semi, marginTop: 8 }}>Story Verse</Text>
          <Text style={{ color: t.muted, fontSize: 13, fontFamily: F.reg }}>Read deeper. Write freely. Keep every story alive.</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.reg, marginTop: 4 }}>Version {APP_VERSION}</Text>
        </View>
        {ITEMS.map(([h, b, url]) => (
          <Pressable key={h} disabled={!url} onPress={() => url && Linking.openURL(url)} style={{ marginHorizontal: 20, marginTop: 12, padding: 16, borderRadius: 20, backgroundColor: t.card }}>
            <Text style={{ color: t.text, fontSize: 15, fontFamily: F.med }}>{h}</Text>
            <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19, fontFamily: F.reg, marginTop: 6 }}>{b}</Text>
            {url ? <Text style={{ color: t.link, fontSize: 12, fontFamily: F.med, marginTop: 8 }}>Open ›</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
