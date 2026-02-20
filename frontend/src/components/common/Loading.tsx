/**
 * Loading Component - BITE AI Design System
 * Shimmer and spinner loading states
 */

import React from 'react';
import clsx from 'clsx';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className,
}) => {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  return (
    <div
      className={clsx('animate-spin rounded-full border-4 border-gray-200', sizes[size], className)}
      style={{
        borderTopColor: '#0891B2',
      }}
    />
  );
};

interface LoadingProps {
  fullScreen?: boolean;
  message?: string;
}

export const Loading: React.FC<LoadingProps> = ({ fullScreen = false, message }) => {
  const Container = fullScreen ? 'div' : React.Fragment;
  const containerProps = fullScreen
    ? { className: 'fixed inset-0 flex items-center justify-center bg-white bg-opacity-90 z-50' }
    : {};

  return (
    <Container {...containerProps}>
      <div className="flex flex-col items-center justify-center space-y-4">
        <LoadingSpinner size="lg" />
        {message && <p className="text-gray-600 dark:text-gray-300 font-medium">{message}</p>}
      </div>
    </Container>
  );
};

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'rectangular',
}) => {
  const variants = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  return (
    <div
      className={clsx(
        'animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%]',
        variants[variant],
        className
      )}
      style={{
        animation: 'shimmer 1.5s ease-in-out infinite',
      }}
    />
  );
};

export default Loading;

