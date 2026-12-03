import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

type Props = {
  size?: number; stroke?: number; progress: number; color: string; track: string;
  grad?: [string, string]; children?: React.ReactNode;
};

// Circular progress ring with a gradient stroke, a soft glow and a bright end cap. progress goes from 0 to 1.
export default function Ring({ size = 92, stroke = 9, progress, color, track, grad, children }: Props) {
  const id = useId().replace(/:/g, '');
  const g = grad || [color, color];
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  const ang = (p * 360 - 90) * (Math.PI / 180);
  const hx = size / 2 + r * Math.cos(ang);
  const hy = size / 2 + r * Math.sin(ang);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={g[0]} />
            <Stop offset="1" stopColor={g[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" opacity={0.55} />
        {p > 0 && (
          <>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={g[0]} strokeWidth={stroke + 7} fill="none" opacity={0.16}
              strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={c * (1 - p)}
              rotation={-90} origin={`${size / 2}, ${size / 2}`} />
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#g${id})`} strokeWidth={stroke} fill="none"
              strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={c * (1 - p)}
              rotation={-90} origin={`${size / 2}, ${size / 2}`} />
            <Circle cx={hx} cy={hy} r={stroke / 4} fill="#fff" opacity={0.9} />
          </>
        )}
      </Svg>
      {children}
    </View>
  );
}
