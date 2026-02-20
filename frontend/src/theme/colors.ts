/**
 * BITE AI Design System - Color Palette
 * Modern, professional medical aesthetic
 */

export const colors = {
  // Primary Colors
  primary: {
    main: '#0891B2',      // Medical teal/blue
    light: '#06B6D4',
    dark: '#0E7490',
    50: '#ECFEFF',
    100: '#CFFAFE',
    200: '#A5F3FC',
    300: '#67E8F9',
    400: '#22D3EE',
    500: '#0891B2',
    600: '#0E7490',
    700: '#155E75',
    800: '#164E63',
    900: '#1E3A8A',
  },

  // Secondary Colors
  secondary: {
    main: '#6366F1',      // Soft purple
    light: '#818CF8',
    dark: '#4F46E5',
    50: '#EEF2FF',
    100: '#E0E7FF',
    200: '#C7D2FE',
    300: '#A5B4FC',
    400: '#818CF8',
    500: '#6366F1',
    600: '#4F46E5',
    700: '#4338CA',
    800: '#3730A3',
    900: '#312E81',
  },

  // Accent Colors
  success: {
    main: '#10B981',      // Green for success
    light: '#34D399',
    dark: '#059669',
    bg: '#D1FAE5',
  },

  warning: {
    main: '#F59E0B',
    light: '#FBBF24',
    dark: '#D97706',
    bg: '#FEF3C7',
  },

  error: {
    main: '#EF4444',      // Coral for alerts
    light: '#F87171',
    dark: '#DC2626',
    bg: '#FEE2E2',
  },

  info: {
    main: '#3B82F6',
    light: '#60A5FA',
    dark: '#2563EB',
    bg: '#DBEAFE',
  },

  // Neutral Colors
  neutral: {
    white: '#FFFFFF',
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
    black: '#000000',
  },

  // Gradients
  gradients: {
    primary: 'linear-gradient(135deg, #0891B2 0%, #6366F1 100%)',
    hero: 'linear-gradient(135deg, #CFFAFE 0%, #E0E7FF 100%)',
    card: 'linear-gradient(135deg, #FFFFFF 0%, #F9FAFB 100%)',
    success: 'linear-gradient(135deg, #10B981 0%, #34D399 100%)',
    warning: 'linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)',
  },

  // Semantic Colors
  background: {
    default: '#F9FAFB',
    paper: '#FFFFFF',
    elevated: '#FFFFFF',
  },

  text: {
    primary: '#111827',
    secondary: '#6B7280',
    disabled: '#9CA3AF',
    inverse: '#FFFFFF',
  },

  border: {
    light: '#E5E7EB',
    main: '#D1D5DB',
    dark: '#9CA3AF',
  },

  // Medical-specific colors
  medical: {
    tooth: '#FFFBEB',
    cavity: '#FEE2E2',
    gum: '#FECACA',
    healthy: '#D1FAE5',
  },
} as const;

export type ColorPalette = typeof colors;
