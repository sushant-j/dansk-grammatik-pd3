import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import type { WordTiming } from '../../speaking/wordTimings';

/**
 * Hearing just the selected part of a Danish text. Web only
 * (SelectionPlayer.web.tsx): React Native text has no selection events, so
 * on a phone app the texts are shown as they are and the play buttons read
 * them whole.
 */
export function SelectionPlayer({ children }: { timings?: Record<string, WordTiming[]>; children: React.ReactNode }) {
  return <>{children}</>;
}

/** Marks a Danish text whose selection can be played. Web only. */
export function SayBlock({ children, style }: { text: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={style}>{children}</View>;
}

/** Whether selecting text plays it (shown as a hint). */
export const SELECTION_PLAYS = false;
