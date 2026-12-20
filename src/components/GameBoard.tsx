import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { candidates } from '@/game/engine';
import type { Category, Figure, Move } from '@/game/types';
import { colors, space } from '@/theme';

import { StickyNote } from './StickyNote';
import { Body, Button, Card, Confirm, Heading, Notice, Sheet } from './ui';

export interface GameResult {
  won: boolean;
  myFigure?: Figure;
  theirFigure?: Figure;
}

interface Props {
  category: Category;
  myMoves: Move[];
  theirMoves: Move[];
  myTurn: boolean;
  opponentName: string;
  result: GameResult | null;
  busy?: boolean;
  error?: string | null;
  onAsk: (questionId: string) => void;
  onGuess: (figureId: string) => void;
  onResign: () => void;
  onAgain?: () => void;
  onExit: () => void;
}

export function GameBoard({
  category,
  myMoves,
  theirMoves,
  myTurn,
  opponentName,
  result,
  busy,
  error,
  onAsk,
  onGuess,
  onResign,
  onAgain,
  onExit,
}: Props) {
  const [sheet, setSheet] = useState<'ask' | 'guess' | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);

  const possible = candidates(category, myMoves);
  const possibleIds = new Set(possible.map((f) => f.id));
  const asked = new Set(myMoves.filter((m) => m.kind === 'ask').map((m) => m.questionId));
  const openQuestions = category.questions.filter((q) => !asked.has(q.id));
  const figuresSorted = [...category.figures].sort(
    (a, b) => Number(possibleIds.has(b.id)) - Number(possibleIds.has(a.id)),
  );
  const theirAsks = theirMoves.filter((m) => m.kind === 'ask').length;
  const theirGuesses = theirMoves.length - theirAsks;
  const canMove = myTurn && !result && !busy;

  return (
    <View style={{ gap: space.m }}>
      <View style={styles.top}>
        {result?.myFigure ? (
          <StickyNote emoji={result.myFigure.emoji} text={result.myFigure.name} />
        ) : (
          <StickyNote text="?" />
        )}
        <View style={{ flex: 1, gap: space.xs }}>
          {result ? (
            <>
              <Heading>{result.won ? 'Gewonnen!' : 'Verloren'}</Heading>
              <Body>
                {result.myFigure ? `Du warst: ${result.myFigure.name}.` : ''}
                {result.theirFigure ? ` ${opponentName} war: ${result.theirFigure.name}.` : ''}
              </Body>
            </>
          ) : (
            <>
              <Heading>{myTurn ? 'Du bist dran' : `${opponentName} ist dran`}</Heading>
              <Body soft>
                {possible.length === 1
                  ? 'Nur noch eine Figur passt zu deinen Antworten.'
                  : `Noch ${possible.length} von ${category.figures.length} Figuren möglich.`}
              </Body>
            </>
          )}
        </View>
      </View>

      <Notice text={error ?? null} />

      {result ? (
        <View style={{ gap: space.s }}>
          {onAgain ? <Button testID="again" label="Noch eine Partie" onPress={onAgain} /> : null}
          <Button testID="exit" label="Zur Startseite" kind="secondary" onPress={onExit} />
        </View>
      ) : (
        <View style={{ gap: space.s }}>
          <Button
            testID="open-ask"
            label="Frage stellen"
            disabled={!canMove || openQuestions.length === 0}
            busy={busy}
            onPress={() => setSheet('ask')}
          />
          <Button
            testID="open-guess"
            label="Ich weiß, wer ich bin"
            kind="secondary"
            disabled={!canMove}
            onPress={() => setSheet('guess')}
          />
        </View>
      )}

      <Card>
        <Heading>Das weißt du über dich</Heading>
        {myMoves.length === 0 ? <Body soft>Noch nichts. Stell deine erste Frage.</Body> : null}
        {[...myMoves].reverse().map((move, index) => (
          <MoveRow key={myMoves.length - index} move={move} category={category} />
        ))}
      </Card>

      <Card>
        <Heading>{opponentName}</Heading>
        <Body soft>
          {theirMoves.length === 0
            ? 'Hat noch keinen Zug gemacht.'
            : `${theirAsks} ${theirAsks === 1 ? 'Frage' : 'Fragen'} gestellt, ${theirGuesses} ${theirGuesses === 1 ? 'Fehltipp' : 'Fehltipps'}.`}
        </Body>
      </Card>

      {!result ? <Button testID="resign" label="Aufgeben" kind="quiet" onPress={() => setConfirmResign(true)} /> : null}

      <Sheet visible={sheet === 'ask'} title="Welche Frage stellst du?" onClose={() => setSheet(null)}>
        {openQuestions.map((q) => (
          <Pressable
            key={q.id}
            testID={`q-${q.id}`}
            accessibilityRole="button"
            style={styles.option}
            onPress={() => {
              setSheet(null);
              onAsk(q.id);
            }}>
            <Text style={styles.optionText}>{q.text}</Text>
          </Pressable>
        ))}
      </Sheet>

      <Sheet visible={sheet === 'guess'} title="Wer bist du?" onClose={() => setSheet(null)}>
        <Body soft>Ein falscher Tipp kostet deinen Zug. Ausgegraute Figuren passen nicht zu deinen Antworten.</Body>
        {figuresSorted.map((f) => (
          <Pressable
            key={f.id}
            testID={`f-${f.id}`}
            accessibilityRole="button"
            style={[styles.option, styles.figureOption, !possibleIds.has(f.id) && { opacity: 0.4 }]}
            onPress={() => {
              setSheet(null);
              onGuess(f.id);
            }}>
            <Text style={{ fontSize: 26 }}>{f.emoji}</Text>
            <Text style={[styles.optionText, { flex: 1 }]}>{f.name}</Text>
          </Pressable>
        ))}
      </Sheet>

      <Confirm
        visible={confirmResign}
        title="Partie aufgeben?"
        text={`Dann gewinnt ${opponentName}.`}
        confirmLabel="Aufgeben"
        danger
        onCancel={() => setConfirmResign(false)}
        onConfirm={() => {
          setConfirmResign(false);
          onResign();
        }}
      />
    </View>
  );
}

function MoveRow({ move, category }: { move: Move; category: Category }) {
  const text =
    move.kind === 'ask'
      ? (category.questions.find((q) => q.id === move.questionId)?.text ?? 'Frage')
      : `Tipp: ${category.figures.find((f) => f.id === move.figureId)?.name ?? 'Figur'}`;
  const label = move.kind === 'ask' ? (move.result ? 'Ja' : 'Nein') : move.result ? 'Richtig' : 'Falsch';
  return (
    <View style={styles.moveRow}>
      <Text style={[styles.optionText, { flex: 1 }]}>{text}</Text>
      <View style={[styles.chip, { backgroundColor: move.result ? colors.yesSoft : colors.noSoft }]}>
        <Text style={[styles.chipText, { color: move.result ? colors.yes : colors.no }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.l, paddingVertical: space.s, paddingLeft: space.s },
  option: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: space.m,
    minHeight: 52,
    justifyContent: 'center',
  },
  figureOption: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  optionText: { fontSize: 16, lineHeight: 22, color: colors.ink },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.s,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, minWidth: 64, alignItems: 'center' },
  chipText: { fontSize: 15, fontWeight: '700' },
});
