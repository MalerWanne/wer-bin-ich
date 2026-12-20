import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Heading, Screen } from '@/components/ui';
import { CategoryPicker } from '@/components/CategoryPicker';
import type { Difficulty } from '@/game/engine';
import type { CategoryId } from '@/game/types';
import { colors, space } from '@/theme';

const LEVELS: { id: Difficulty; label: string; hint: string }[] = [
  { id: 'leicht', label: 'Leicht', hint: 'Der Bot fragt planlos drauflos.' },
  { id: 'mittel', label: 'Mittel', hint: 'Der Bot stellt nur Fragen, die ihm weiterhelfen.' },
  { id: 'schwer', label: 'Schwer', hint: 'Der Bot stellt immer die beste Frage.' },
];

export default function BotSetup() {
  const [category, setCategory] = useState<CategoryId>('tiere');
  const [difficulty, setDifficulty] = useState<Difficulty>('mittel');
  return (
    <Screen>
      <Heading>Wer könntest du sein?</Heading>
      <CategoryPicker value={category} onChange={setCategory} />
      <Heading>Wie stark ist der Bot?</Heading>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        {LEVELS.map((l) => (
          <Pressable
            key={l.id}
            testID={`level-${l.id}`}
            accessibilityRole="radio"
            accessibilityState={{ selected: difficulty === l.id }}
            onPress={() => setDifficulty(l.id)}
            style={[styles.level, difficulty === l.id && styles.selected]}>
            <Text style={styles.tileText}>{l.label}</Text>
          </Pressable>
        ))}
      </View>
      <Body soft>{LEVELS.find((l) => l.id === difficulty)!.hint}</Body>
      <Button
        testID="start-bot"
        label="Partie starten"
        onPress={() => router.push({ pathname: '/bot', params: { category, difficulty } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  level: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: 'transparent',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.primary, backgroundColor: '#F1EFFF' },
  tileText: { fontSize: 16, fontWeight: '600', color: colors.ink, textAlign: 'center' },
});
