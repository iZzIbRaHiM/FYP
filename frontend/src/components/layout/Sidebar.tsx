import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  HomeIcon,
  PhotoIcon,
  DocumentTextIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon,
  CogIcon,
  HeartIcon,
  EnvelopeIcon,
  UsersIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  CpuChipIcon,
  ServerIcon,
} from '@heroicons/react/24/outline';
import clsx from 'clsx';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const patientNavigation: SidebarItem[] = [
  { name: 'Dashboard', href: '/patient/dashboard', icon: HomeIcon },
  { name: 'Upload Image', href: '/patient/upload', icon: PhotoIcon },
  { name: 'My Reports', href: '/patient/reports', icon: DocumentTextIcon },
  { name: 'Appointments', href: '/patient/appointments', icon: CalendarIcon },
  { name: 'Messages', href: '/patient/messaging', icon: EnvelopeIcon },
  { name: 'Medical History', href: '/patient/medical-history', icon: HeartIcon },
  { name: 'Feedback', href: '/patient/feedback', icon: ChatBubbleLeftRightIcon },
  { name: 'Settings', href: '/patient/settings', icon: CogIcon },
];

const dentistNavigation: SidebarItem[] = [
  { name: 'Dashboard', href: '/dentist/dashboard', icon: HomeIcon },
  { name: 'Patient Records', href: '/dentist/patients', icon: DocumentTextIcon },
  { name: 'AI Verification', href: '/dentist/verification', icon: PhotoIcon },
  { name: 'Schedule', href: '/dentist/schedule', icon: CalendarIcon },
  { name: 'Messages', href: '/dentist/messaging', icon: EnvelopeIcon },
  { name: 'Settings', href: '/dentist/settings', icon: CogIcon },
];

const adminNavigation: SidebarItem[] = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: HomeIcon },
  { name: 'Users', href: '/admin/users', icon: UsersIcon },
  { name: 'Image Reviews', href: '/admin/image-reviews', icon: PhotoIcon },
  { name: 'Diagnosis Reviews', href: '/admin/diagnosis-reviews', icon: DocumentTextIcon },
  { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon },
  { name: 'AI Performance', href: '/admin/ai-performance', icon: CpuChipIcon },
  { name: 'Audit Logs', href: '/admin/audit-logs', icon: ClipboardDocumentListIcon },
  { name: 'System Status', href: '/admin/system-status', icon: ServerIcon },
  { name: 'Settings', href: '/admin/settings', icon: CogIcon },
];

interface SidebarProps {
  role: 'patient' | 'dentist' | 'admin';
}

export const Sidebar: React.FC<SidebarProps> = ({ role }) => {
  const navigation =
    role === 'patient'
      ? patientNavigation
      : role === 'dentist'
      ? dentistNavigation
      : adminNavigation;

  return (
    <div className="flex flex-col w-64 bg-white dark:bg-gray-800 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 dark:border-gray-700 h-full">
      <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
        <nav className="mt-5 flex-1 px-2 space-y-1">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }: { isActive: boolean }) =>
                clsx(
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white',
                  'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors'
                )
              }
            >
              {({ isActive }: { isActive: boolean }) => (
                <>
                  <item.icon
                    className={clsx(
                      isActive
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400',
                      'mr-3 flex-shrink-0 h-6 w-6'
                    )}
                  />
                  {item.name}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
};

