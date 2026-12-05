import React from 'react';
import { Image } from 'react-native';
import { useTheme } from '../theme';

const SRC = {
  blend: require('../../assets/brand/logo-blend.png'),
  white: require('../../assets/brand/logo-white.png'),
  black: require('../../assets/brand/logo-black.png'),
  sky: require('../../assets/brand/logo-sky.png'),
};

// The Sxiri symbol, drawn from the supplied logo files. Never stretched: the width sets the height.
export default function Logo({ size = 28, variant }: { size?: number; variant?: keyof typeof SRC }) {
  const t = useTheme();
  // white mark on dark screens, black mark on light screens, unless a variant is asked for
  variant = variant ?? (t.mode === 'dark' ? 'white' : 'black');
  const ratio = variant === 'blend' ? 743 / 991 : variant === 'black' ? 650 / 890 : variant === 'white' ? 585 / 801 : 538 / 730;
  return <Image source={SRC[variant]} style={{ width: size, height: size * ratio }} resizeMode="contain" />;
}
