import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_LIST } from '@/game/data';
import type { CategoryId } from '@/game/types';
import { colors, space } from '@/theme';

export function CategoryPicker({ value, onChange }: { value: CategoryId; onChange: (id: CategoryId) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.grid}>
      {CATEGORY_LIST.map((c) => (
        <Pressable
          key={c.id}
          testID={`cat-${c.id}`}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === c.id }}
          onPress={() => onChange(c.id)}
          style={[styles.tile, value === c.id && styles.selected]}>
          <Text style={{ fontSize: 34 }}>{c.emoji}</Text>
          <Text style={styles.tileText}>{c.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const pickerStyles = StyleSheet.create({
  selected: { borderColor: colors.primary, backgroundColor: '#F1EFFF' },
  text: { fontSize: 16, fontWeight: '600', color: colors.ink, textAlign: 'center' },
});

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent',
    padding: space.m,
    alignItems: 'center',
    gap: space.xs,
  },
  selected: pickerStyles.selected,
  tileText: pickerStyles.text,
});
