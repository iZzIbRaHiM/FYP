/**
 * Dark Mode Utilities - BITE AI Platform
 * Centralized dark mode class helpers for consistent theming
 */

/**
 * Standard dark mode class patterns
 * Use these in all new components to ensure dark mode support
 */
export const darkModeClasses = {
  // Page containers
  page: 'min-h-screen bg-gray-50 dark:bg-gray-900',
  pageAlt: 'min-h-screen bg-white dark:bg-gray-900',
  
  // Cards & Containers
  card: 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700',
  cardHover: 'bg-white dark:bg-gray-800 hover:shadow-lg dark:hover:shadow-gray-900/50',
  
  // Text
  heading: 'text-gray-900 dark:text-white',
  subheading: 'text-gray-700 dark:text-gray-200',
  body: 'text-gray-600 dark:text-gray-300',
  muted: 'text-gray-500 dark:text-gray-400',
  placeholder: 'text-gray-400 dark:text-gray-500',
  
  // Inputs
  input: 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500',
  inputFocus: 'focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent',
  
  // Buttons
  buttonPrimary: 'bg-primary-500 dark:bg-primary-600 hover:bg-primary-600 dark:hover:bg-primary-700 text-white',
  buttonSecondary: 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white',
  buttonOutline: 'border-2 border-primary-500 dark:border-primary-400 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30',
  
  // Borders
  border: 'border-gray-200 dark:border-gray-700',
  borderSubtle: 'border-gray-100 dark:border-gray-800',
  divider: 'border-t border-gray-200 dark:border-gray-700',
  
  // Hover states
  hoverBg: 'hover:bg-gray-100 dark:hover:bg-gray-700',
  hoverText: 'hover:text-gray-900 dark:hover:text-white',
  
  // Active/Selected states
  active: 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400',
  
  // Shadows
  shadow: 'shadow-lg dark:shadow-gray-900/50',
  shadowSm: 'shadow-sm dark:shadow-gray-900/20',
  
  // Navigation
  navItem: 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700',
  navItemActive: 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400',
  
  // Modals
  modal: 'bg-white dark:bg-gray-800 shadow-2xl dark:shadow-gray-900/50',
  modalOverlay: 'bg-black bg-opacity-40 dark:bg-opacity-60',
  
  // Tables
  tableHeader: 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400',
  tableRow: 'bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800',
  tableBorder: 'divide-y divide-gray-200 dark:divide-gray-700',
  
  // Loading states
  skeleton: 'bg-gray-200 dark:bg-gray-700 animate-pulse',
  
  // Status colors (already adjusted for dark mode)
  success: 'text-green-600 dark:text-green-400',
  warning: 'text-yellow-600 dark:text-yellow-400',
  error: 'text-red-600 dark:text-red-400',
  info: 'text-blue-600 dark:text-blue-400',
  
  // Badges
  badgeSuccess: 'bg-success-100 dark:bg-success-900/30 text-success-800 dark:text-success-400 border-success-200 dark:border-success-700',
  badgeWarning: 'bg-alert-100 dark:bg-alert-900/30 text-alert-800 dark:text-alert-400 border-alert-200 dark:border-alert-700',
  badgeError: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 border-red-200 dark:border-red-700',
  badgeInfo: 'bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-400 border-primary-200 dark:border-primary-700',
  badgeNeutral: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-600',
};

/**
 * Helper function to combine dark mode classes
 */
export const dm = (...classes: string[]) => classes.join(' ');

/**
 * Template for new components - always include dark mode support
 */
export const componentTemplate = `
import React from 'react';
import { darkModeClasses as dm } from '../utils/darkModeClasses';

export const NewComponent: React.FC = () => {
  return (
    <div className={dm.page}>
      <div className="max-w-7xl mx-auto p-6">
        <h1 className={dm.heading}>Title</h1>
        <p className={dm.body}>Content</p>
        
        <div className={dm.card + " p-6"}>
          <h2 className={dm.subheading}>Card Title</h2>
          <p className={dm.muted}>Card content</p>
        </div>
      </div>
    </div>
  );
};
`;

export default darkModeClasses;
