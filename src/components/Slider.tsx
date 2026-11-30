import React, { useState } from 'react';
import { View } from 'react-native';

type Props = { value: number; onChange: (v: number) => void; track: string; fill: string };

// Simple touch slider. value goes from 0 to 1.
export default function Slider({ value, onChange, track, fill }: Props) {
  const [w, setW] = useState(1);
  const set = (x: number) => onChange(Math.min(1, Math.max(0, x / w)));
  return (
    <View
      style={{ flex: 1, height: 32, justifyContent: 'center' }}
      onLayout={(e) => setW(e.nativeEvent.layout.width || 1)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => set(e.nativeEvent.locationX)}
      onResponderMove={(e) => set(e.nativeEvent.locationX)}
    >
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: track }}>
        <View style={{ width: `${value * 100}%`, height: 4, borderRadius: 2, backgroundColor: fill }} />
      </View>
    </View>
  );
}
