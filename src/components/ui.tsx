import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, maxWidth, space } from '@/theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const inner = <View style={styles.inner}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, { flex: 1 }]}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

type ButtonKind = 'primary' | 'secondary' | 'danger' | 'quiet';

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  busy,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  busy?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const inactive = disabled || busy;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        buttonKinds[kind],
        pressed && { opacity: 0.8 },
        inactive && { opacity: 0.45 },
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={kind === 'primary' || kind === 'danger' ? '#fff' : colors.ink} />
      ) : (
        <Text style={[styles.buttonLabel, buttonLabelKinds[kind]]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function Body({
  children,
  soft,
  style,
  testID,
}: {
  children: ReactNode;
  soft?: boolean;
  style?: object;
  testID?: string;
}) {
  return <Text testID={testID} style={[styles.body, soft && { color: colors.inkSoft }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkSoft}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        style={styles.input}
      />
    </View>
  );
}

export function Notice({ text, kind = 'error' }: { text: string | null; kind?: 'error' | 'info' }) {
  if (!text) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, kind === 'error' ? { backgroundColor: colors.noSoft } : { backgroundColor: colors.yesSoft }]}>
      <Text style={[styles.body, { color: kind === 'error' ? colors.no : colors.yes }]}>{text}</Text>
    </View>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.sheetHeader}>
            <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>
              {title}
            </Text>
            <Button label="Schließen" kind="quiet" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ gap: space.s, paddingBottom: space.l }}>{children}</ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function Confirm({
  visible,
  title,
  text,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onCancel}>
      <View style={[styles.sheetBackdrop, { justifyContent: 'center', padding: space.l }]}>
        <View style={styles.dialog}>
          <Heading>{title}</Heading>
          <Body>{text}</Body>
          <Button label={confirmLabel} kind={danger ? 'danger' : 'primary'} busy={busy} onPress={onConfirm} />
          <Button label="Abbrechen" kind="secondary" disabled={busy} onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

const buttonKinds = StyleSheet.create({
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink },
  danger: { backgroundColor: colors.no },
  quiet: { backgroundColor: 'transparent', minHeight: 44, paddingHorizontal: space.s },
});

const buttonLabelKinds = StyleSheet.create({
  primary: { color: '#fff' },
  secondary: { color: colors.ink },
  danger: { color: '#fff' },
  quiet: { color: colors.primary },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: space.m, alignItems: 'center' },
  inner: { width: '100%', maxWidth, gap: space.m, flexGrow: 1 },
  button: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  heading: { fontFamily: fonts.hand, fontSize: 30, lineHeight: 34, color: colors.ink },
  body: { fontSize: 16, lineHeight: 23, color: colors.ink },
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: space.m, gap: space.s },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 50,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: space.m,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  notice: { borderRadius: 12, padding: space.m },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(27,34,80,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: space.m,
    maxHeight: '88%',
    width: '100%',
    maxWidth: maxWidth + 2 * space.m,
    alignSelf: 'center',
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: space.s },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: space.l,
    gap: space.m,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
});
