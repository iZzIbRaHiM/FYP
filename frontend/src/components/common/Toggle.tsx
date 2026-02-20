import React from 'react';
import { Switch } from '@headlessui/react';
import clsx from 'clsx';

interface ToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({
  enabled,
  onChange,
  label,
  description,
  disabled = false,
}) => {
  return (
    <Switch.Group>
      <div className="flex items-center justify-between">
        <span className="flex flex-grow flex-col">
          {label && (
            <Switch.Label className="text-sm font-medium text-gray-700 dark:text-gray-300" passive>
              {label}
            </Switch.Label>
          )}
          {description && (
            <Switch.Description className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-400">
              {description}
            </Switch.Description>
          )}
        </span>
        <Switch
          checked={enabled}
          onChange={onChange}
          disabled={disabled}
          className={clsx(
            enabled ? 'bg-primary-600 dark:bg-primary-500' : 'bg-gray-200 dark:bg-gray-700',
            'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent',
            'transition-colors duration-200 ease-in-out',
            'focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:ring-offset-2 dark:focus:ring-offset-gray-900',
            disabled && 'cursor-not-allowed opacity-50'
          )}
        >
          <span
            aria-hidden="true"
            className={clsx(
              enabled ? 'translate-x-5' : 'translate-x-0',
              'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0',
              'transition duration-200 ease-in-out'
            )}
          />
        </Switch>
      </div>
    </Switch.Group>
  );
};

