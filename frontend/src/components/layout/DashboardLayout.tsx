import React from 'react';
import { Sidebar } from './Sidebar';
import Header from './Header';

interface DashboardLayoutProps {
  role: 'patient' | 'dentist' | 'admin';
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  role,
  children,
}) => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800 dark:bg-gray-900">
      <Header />
      <div className="flex h-[calc(100vh-64px)]">
        <Sidebar role={role} />
        <main className="flex-1 overflow-y-auto">
          <div className="py-6 px-4 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
};

