import React, { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Avatar from './Avatar';
import { loadApp } from '../lib/settings';

// The round profile picture shown in screen headers. Tapping it opens the Profile tab.
export default function HeaderAvatar({ size = 40 }: { size?: number }) {
  const nav = useNavigation<any>();
  const [me, setMe] = useState<{ name: string; avatar?: string }>({ name: '?' });
  useFocusEffect(useCallback(() => { loadApp().then((a) => setMe({ name: a.name || '?', avatar: a.avatar })); }, []));
  return (
    <Pressable onPress={() => nav.navigate('Profile')} hitSlop={8}>
      <Avatar uri={me.avatar} name={me.name} size={size} />
    </Pressable>
  );
}
