/**
 * BITE AI Design System - Main Theme Export
 */

import { colors } from './colors';
import { typography } from './typography';
import { spacing, shadows, borderRadius, zIndex, transitions, breakpoints } from './spacing';

export const theme = {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
  zIndex,
  transitions,
  breakpoints,
} as const;

export type Theme = typeof theme;

export default theme;
