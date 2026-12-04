import React from 'react';
import { Text, View } from 'react-native';
import { F, useTheme } from '../theme';

// Draws the lightweight formatting used in the Studio editor:
// **bold**, *italic*, __underline__, "# " and "## " headings, "- " bullets, "1. " numbers, "> " quotes, "::center::" alignment.
function inline(line: string, base: any, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <Text key={keyPrefix + i} style={{ ...base, fontWeight: '700' }}>{p.slice(2, -2)}</Text>;
    if (p.startsWith('__') && p.endsWith('__') && p.length > 4) return <Text key={keyPrefix + i} style={{ ...base, textDecorationLine: 'underline' }}>{p.slice(2, -2)}</Text>;
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <Text key={keyPrefix + i} style={{ ...base, fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
    return <Text key={keyPrefix + i} style={base}>{p}</Text>;
  });
}

export default function RichPreview({ text }: { text: string }) {
  const t = useTheme();
  const body = t.mode === 'dark' ? '#DCE6F2' : t.text;
  const base = { color: body, fontSize: 17, lineHeight: 30, fontFamily: F.serif };
  return (
    <View>
      {text.split('\n').map((raw, i) => {
        let line = raw;
        let align: 'left' | 'center' | 'right' = 'left';
        const al = /^::(center|right)::\s?/.exec(line);
        if (al) { align = al[1] as 'center' | 'right'; line = line.slice(al[0].length); }
        if (!line.trim()) return <View key={i} style={{ height: 14 }} />;
        if (/^\* \* \*$/.test(line.trim())) return <Text key={i} style={{ ...base, textAlign: 'center', color: t.muted, marginVertical: 8 }}>* * *</Text>;
        const h = /^(#{1,3})\s+(.*)$/.exec(line);
        if (h) return <Text key={i} style={{ ...base, fontSize: h[1].length === 1 ? 26 : h[1].length === 2 ? 21 : 18, lineHeight: 36, fontFamily: F.semi, textAlign: align, marginTop: 10 }}>{inline(h[2], { fontFamily: F.semi }, `h${i}`)}</Text>;
        if (/^>\s?/.test(line)) return (
          <View key={i} style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 12, marginVertical: 4 }}>
            <Text style={{ ...base, fontStyle: 'italic', color: t.muted, textAlign: align }}>{inline(line.replace(/^>\s?/, ''), {}, `q${i}`)}</Text>
          </View>
        );
        const li = /^(-|\d+\.)\s+(.*)$/.exec(line);
        if (li) return (
          <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 6 }}>
            <Text style={base}>{li[1] === '-' ? '•' : li[1]}</Text>
            <Text style={{ ...base, flex: 1 }}>{inline(li[2], {}, `l${i}`)}</Text>
          </View>
        );
        return <Text key={i} style={{ ...base, textAlign: align }}>{inline(line, {}, `p${i}`)}</Text>;
      })}
    </View>
  );
}
