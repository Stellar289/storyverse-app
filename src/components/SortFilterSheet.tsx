import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { F, useTheme } from '../theme';
import { Grad } from './Grad';

export type Group = { key: string; title: string; options: string[]; value: string };

type Props = { visible: boolean; title?: string; groups: Group[]; onChange: (key: string, value: string) => void; onReset: () => void; onClose: () => void };

// A bottom sheet with chip groups, used for "Sort by" and "Filter by" everywhere.
export default function SortFilterSheet({ visible, title = 'Sort and filter', groups, onChange, onReset, onClose }: Props) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingBottom: 24, maxHeight: '82%' }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.border, marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22 }}>
            <Text style={{ color: t.text, fontSize: 18, fontFamily: F.semi }}>{title}</Text>
            <Pressable onPress={onReset}><Text style={{ color: t.link, fontSize: 13, fontFamily: F.med }}>Reset</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 8 }}>
            {groups.map((g) => (
              <View key={g.key} style={{ marginTop: 18 }}>
                <Text style={{ color: t.muted, fontSize: 12, fontFamily: F.med, letterSpacing: 0.8, marginBottom: 10 }}>{g.title.toUpperCase()}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {g.options.map((o) => {
                    const on = g.value === o;
                    return (
                      <Pressable key={o} onPress={() => onChange(g.key, o)} style={{ borderRadius: 18, overflow: 'hidden' }}>
                        {on ? (
                          <Grad diagonal={false} style={{ paddingVertical: 9, paddingHorizontal: 16 }}>
                            <Text style={{ color: t.accentText, fontSize: 13, fontFamily: F.semi }}>{o}</Text>
                          </Grad>
                        ) : (
                          <View style={{ paddingVertical: 9, paddingHorizontal: 16, backgroundColor: t.card2 }}>
                            <Text style={{ color: t.text, fontSize: 13, fontFamily: F.reg }}>{o}</Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
          <Pressable onPress={onClose} style={{ marginHorizontal: 22, marginTop: 18, borderRadius: 24, overflow: 'hidden' }}>
            <Grad diagonal={false} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>Show results</Text>
            </Grad>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
