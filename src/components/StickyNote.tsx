import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

/** Der Zettel auf der Stirn: zeigt „?" oder – nach Spielende – die Figur. */
export function StickyNote({
  emoji,
  text,
  size = 150,
  tilt = -4,
}: {
  emoji?: string;
  text: string;
  size?: number;
  tilt?: number;
}) {
  const big = !emoji && text.length <= 2;
  return (
    <View
      accessible
      accessibilityLabel={text === '?' ? 'Deine geheime Figur' : text}
      style={[styles.note, { width: size, minHeight: size, transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={styles.strip} />
      {emoji ? <Text style={{ fontSize: size * 0.3 }}>{emoji}</Text> : null}
      <Text
        style={[styles.text, { fontSize: big ? size * 0.6 : size * 0.17, lineHeight: big ? size * 0.7 : size * 0.2 }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    backgroundColor: colors.note,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderBottomRightRadius: 22,
    shadowColor: colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 3, height: 6 },
    elevation: 6,
  },
  strip: { position: 'absolute', top: 0, left: 0, right: 0, height: 16, backgroundColor: colors.noteShade },
  text: { fontFamily: fonts.hand, color: colors.ink, textAlign: 'center' },
});
