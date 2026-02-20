import React from 'react';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import Card from '../common/Card';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: 'up' | 'down' | 'neutral';
  loading?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  trend = 'neutral',
  loading = false,
}) => {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-300 dark:text-gray-400 mb-1">{title}</p>
          {loading ? (
            <div className="h-8 w-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded"></div>
          ) : (
            <p className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white">{value}</p>
          )}
          {change !== undefined && (
            <div className="flex items-center mt-2">
              {trend === 'up' && (
                <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 dark:text-green-400 mr-1" />
              )}
              {trend === 'down' && (
                <ArrowTrendingDownIcon className="h-4 w-4 text-red-500 dark:text-red-400 mr-1" />
              )}
              <span
                className={clsx(
                  'text-sm font-medium',
                  trend === 'up' && 'text-green-600 dark:text-green-400',
                  trend === 'down' && 'text-red-600 dark:text-red-400',
                  trend === 'neutral' && 'text-gray-600 dark:text-gray-400'
                )}
              >
                {change > 0 && '+'}{change}%
              </span>
              {changeLabel && (
                <span className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-400 ml-2">{changeLabel}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div className="ml-4">
            <div className="p-3 bg-primary-50 dark:bg-primary-900/30 rounded-lg">
              <Icon className="h-8 w-8 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

