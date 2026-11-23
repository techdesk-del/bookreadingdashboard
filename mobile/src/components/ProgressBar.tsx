import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radii } from '../theme/tokens';
import type { ReadingStatus } from '../types/dashboard';

interface ProgressBarProps {
  percent: number;
  status?: ReadingStatus;
  height?: number;
}

export default function ProgressBar({
  percent,
  status = 'Reading',
  height = 6,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const fill =
    status === 'Completed'
      ? colors.emerald
      : status === 'Dropped'
      ? colors.rose
      : colors.blue;

  return (
    <View style={[styles.track, { height }]}>
      <View
        style={[
          styles.bar,
          {
            width: `${clamped}%`,
            backgroundColor: fill,
            height,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: colors.border,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  bar: {
    borderRadius: radii.full,
  },
});
