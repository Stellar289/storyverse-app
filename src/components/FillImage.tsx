import React, { useState } from 'react';
import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';

// A picture that always fills its parent exactly (cover fit). Measures the parent, so it never
// shows at its own natural size or leaves empty colored edges.
export default function FillImage({ source, style, opacity = 1 }: { source: ImageSourcePropType; style?: StyleProp<ViewStyle>; opacity?: number }) {
  const [s, setS] = useState({ w: 0, h: 0 });
  return (
    <View pointerEvents="none" onLayout={(e) => setS({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }, style]}>
      {s.w > 0 && s.h > 0 ? <Image source={source} resizeMode="cover" style={{ width: s.w, height: s.h, opacity }} /> : null}
    </View>
  );
}
