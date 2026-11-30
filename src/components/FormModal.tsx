import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { F, useTheme } from '../theme';

export type Field = { key: string; label: string; multiline?: boolean; options?: string[]; placeholder?: string; numeric?: boolean };

type Props = {
  visible: boolean;
  title: string;
  fields: Field[];
  initial?: Record<string, string>;
  saveLabel?: string;
  onSave: (v: Record<string, string>) => void;
  onDelete?: () => void;
  onClose: () => void;
};

// Simple bottom sheet form used for projects, chapters, characters, places and notes.
export default function FormModal({ visible, title, fields, initial, saveLabel = 'Save', onSave, onDelete, onClose }: Props) {
  const t = useTheme();
  const [v, setV] = useState<Record<string, string>>({});
  useEffect(() => {
    if (visible) {
      const base: Record<string, string> = {};
      fields.forEach((f) => { base[f.key] = initial?.[f.key] ?? (f.options ? f.options[0] : ''); });
      setV(base);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const ok = (v[fields[0].key] ?? '').trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={{ maxHeight: '85%', backgroundColor: t.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: 28 }}>
          <Text style={{ color: t.text, fontSize: 20, fontFamily: F.semi, marginBottom: 8 }}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {fields.map((f) => (
              <View key={f.key} style={{ marginTop: 12 }}>
                <Text style={{ color: t.link, fontSize: 12, letterSpacing: 1, fontFamily: F.semi, marginBottom: 6 }}>{f.label.toUpperCase()}</Text>
                {f.options ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {f.options.map((o) => {
                      const on = v[f.key] === o;
                      return (
                        <Pressable key={o} onPress={() => setV({ ...v, [f.key]: o })}
                          style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, backgroundColor: on ? t.accent : t.card2 }}>
                          <Text style={{ fontSize: 13, fontFamily: on ? F.semi : F.reg, color: on ? t.accentText : t.text }}>{o}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    value={v[f.key] ?? ''}
                    onChangeText={(x) => setV({ ...v, [f.key]: x })}
                    multiline={f.multiline}
                    keyboardType={f.numeric ? 'number-pad' : 'default'}
                    placeholder={f.placeholder}
                    placeholderTextColor={t.muted}
                    style={{ color: t.text, fontSize: 15, fontFamily: F.reg, backgroundColor: t.card2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: f.multiline ? 90 : undefined, textAlignVertical: f.multiline ? 'top' : 'center' }}
                  />
                )}
              </View>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            {onDelete && (
              <Pressable onPress={onDelete} style={{ height: 50, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1.5, borderColor: '#C0504D', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#E5736F', fontFamily: F.med }}>Delete</Text>
              </Pressable>
            )}
            <Pressable onPress={() => ok && onSave(v)} style={{ flex: 1, height: 50, borderRadius: 14, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: ok ? 1 : 0.5 }}>
              <Text style={{ color: t.accentText, fontSize: 15, fontFamily: F.semi }}>{saveLabel}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
