import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { PositionEval, ReviewedMove } from '@/core/review';
import { winPercent } from '@/core/review';
import { useTheme } from '@/theme';

import { JUDGEMENT_INFO } from './format';

/**
 * White's chance to win after every ply (light area = White). Mistakes are marked with dots in their colour.
 * Tapping the graph jumps to the nearest ply.
 */
export function EvalGraph({
  evals,
  moves,
  current,
  width,
  height = 72,
  onSelect,
}: {
  evals: readonly (PositionEval | null)[];
  moves: readonly ReviewedMove[];
  /** Selected ply (0 = start position). */
  current: number;
  width: number;
  height?: number;
  onSelect: (ply: number) => void;
}) {
  const theme = useTheme();
  const n = Math.max(2, evals.length);
  const x = (ply: number) => (ply / (n - 1)) * width;
  const y = (e: PositionEval) => (1 - winPercent(e) / 100) * height;

  // The line stops at the first position not evaluated yet.
  const known: { ply: number; y: number }[] = [];
  for (let ply = 0; ply < evals.length; ply += 1) {
    const e = evals[ply];
    if (!e) break;
    known.push({ ply, y: y(e) });
  }
  const line = known.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.ply).toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = known.length ? `${line} L${x(known.at(-1)!.ply).toFixed(1)},${height} L0,${height} Z` : '';

  const onPress = (e: GestureResponderEvent) => {
    const ply = Math.round((e.nativeEvent.locationX / width) * (n - 1));
    onSelect(Math.max(0, Math.min(evals.length - 1, ply)));
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="adjustable"
      accessibilityLabel="Evaluation graph"
      style={[styles.wrap, { width, height, borderColor: theme.border }]}>
      <Svg width={width} height={height} pointerEvents="none">
        <Rect x={0} y={0} width={width} height={height} fill="#3A3833" />
        {area ? <Path d={area} fill="#ECEAE4" /> : null}
        <Line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="#8A8478"
          strokeWidth={1}
          strokeDasharray="3,3"
        />
        <Line x1={x(current)} y1={0} x2={x(current)} y2={height} stroke={theme.accent} strokeWidth={2} />
        {moves
          .filter((m) => m.judgement === 'mistake' || m.judgement === 'blunder' || m.judgement === 'inaccuracy')
          .map((m) => {
            const after = evals[m.ply + 1];
            if (!after) return null;
            return (
              <Circle
                key={m.ply}
                cx={x(m.ply + 1)}
                cy={y(after)}
                r={m.judgement === 'inaccuracy' ? 2.5 : 3.5}
                fill={JUDGEMENT_INFO[m.judgement].color}
                stroke="#000"
                strokeWidth={0.5}
              />
            );
          })}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 8, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});
