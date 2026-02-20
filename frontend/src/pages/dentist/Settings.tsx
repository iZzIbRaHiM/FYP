/**
 * Settings Page (Dentist) - BITE AI Platform
 * Manage profile, preferences, notifications, and account settings
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  UserIcon,
  BellIcon,
  ShieldCheckIcon,
  PaintBrushIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Checkbox } from '../../components/common/Checkbox';
import { Badge } from '../../components/common/Badge';
import useThemeStore from '../../store/themeStore';
import toast from 'react-hot-toast';

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security' | 'preferences'>('profile');
  const { theme, setTheme } = useThemeStore();
  const [profileData, setProfileData] = useState({
    firstName: 'Dr. Sarah',
    lastName: 'Johnson',
    email: 'sarah.johnson@example.com',
    phone: '+1 234 567 8900',
    specialization: 'General Dentistry',
    licenseNumber: 'DDS-12345',
    clinicName: 'Johnson Dental Care',
    clinicAddress: '123 Main St, City, State 12345',
    bio: 'Experienced dentist with 10+ years in practice',
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    newDiagnosis: true,
    appointmentReminders: true,
    patientMessages: true,
    systemUpdates: false,
  });

  const settingsTabs = [
    {
      id: 'profile',
      name: 'Profile',
      icon: UserIcon,
      description: 'Manage your personal and professional information',
    },
    {
      id: 'notifications',
      name: 'Notifications',
      icon: BellIcon,
      description: 'Configure your notification preferences',
    },
    {
      id: 'security',
      name: 'Security',
      icon: ShieldCheckIcon,
      description: 'Password, two-factor authentication, and security settings',
    },
    {
      id: 'preferences',
      name: 'Preferences',
      icon: PaintBrushIcon,
      description: 'Customize your experience',
    },
  ];

  const renderProfileTab = () => (
    <div className="space-y-6">
      {/* Profile Picture */}
      <div className="flex items-center gap-6">
        <div className="h-24 w-24 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
          {profileData.firstName.charAt(0)}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Profile Photo</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Update your profile picture</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Upload Photo
            </Button>
            <Button variant="ghost" size="sm">
              Remove
            </Button>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="First Name"
            value={profileData.firstName}
            onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
          />
          <Input
            label="Last Name"
            value={profileData.lastName}
            onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            value={profileData.email}
            onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
          />
          <Input
            label="Phone"
            type="tel"
            value={profileData.phone}
            onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
          />
        </div>
      </div>

      {/* Professional Information */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Professional Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Specialization"
            value={profileData.specialization}
            onChange={(e) => setProfileData({ ...profileData, specialization: e.target.value })}
          />
          <Input
            label="License Number"
            value={profileData.licenseNumber}
            onChange={(e) => setProfileData({ ...profileData, licenseNumber: e.target.value })}
          />
          <Input
            label="Clinic Name"
            value={profileData.clinicName}
            onChange={(e) => setProfileData({ ...profileData, clinicName: e.target.value })}
            className="md:col-span-2"
          />
          <Input
            label="Clinic Address"
            value={profileData.clinicAddress}
            onChange={(e) => setProfileData({ ...profileData, clinicAddress: e.target.value })}
            className="md:col-span-2"
          />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
            <textarea
              value={profileData.bio}
              onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Tell patients about yourself..."
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button variant="outline">Cancel</Button>
        <Button variant="primary">Save Changes</Button>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Notification Channels</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Choose how you want to receive notifications</p>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.emailNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    emailNotifications: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">Receive notifications via email</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.smsNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    smsNotifications: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">SMS Notifications</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">Receive notifications via text message</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Notification Types</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Select which notifications you want to receive</p>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.newDiagnosis}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    newDiagnosis: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">New AI Diagnosis</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">When a new diagnosis needs verification</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.appointmentReminders}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    appointmentReminders: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Appointment Reminders</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">Reminders before scheduled appointments</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.patientMessages}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    patientMessages: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Patient Messages</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">When you receive new messages from patients</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={notificationSettings.systemUpdates}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    systemUpdates: e.target.checked,
                  })
                }
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">System Updates</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">News and updates about BITE AI</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button variant="outline">Cancel</Button>
        <Button variant="primary">Save Preferences</Button>
      </div>
    </div>
  );

  const renderSecurityTab = () => (
    <div className="space-y-6">
      {/* Change Password */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Change Password</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Update your password regularly for security</p>
        <div className="space-y-4 max-w-md">
          <Input label="Current Password" type="password" placeholder="Enter current password" />
          <Input label="New Password" type="password" placeholder="Enter new password" />
          <Input label="Confirm New Password" type="password" placeholder="Confirm new password" />
          <Button variant="primary">Update Password</Button>
        </div>
      </div>

      {/* Two-Factor Authentication */}
      <div className="border-t pt-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Two-Factor Authentication</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">Add an extra layer of security to your account</p>
          </div>
          <Button variant="outline">Enable 2FA</Button>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Active Sessions</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Manage your active login sessions</p>
        <div className="space-y-3">
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Windows • Chrome</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">IP: 192.168.1.1 • Active now</p>
            </div>
            <Badge variant="success">Current</Badge>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">iPhone • Safari</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">IP: 192.168.1.2 • 2 hours ago</p>
            </div>
            <Button variant="ghost" size="sm">
              Revoke
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white mb-4">Appearance</h3>
        <div className="space-y-3">
          <div className="p-4 bg-gray-50 dark:bg-gray-800 dark:bg-gray-800 rounded-lg">
            <p className="font-medium text-gray-900 dark:text-white dark:text-white mb-3">Theme</p>
            <div className="flex gap-3">
              <button
                onClick={() => setTheme('light')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  theme === 'light'
                    ? 'bg-white dark:bg-gray-700 border-2 border-primary-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-gray-700 border-2 border-primary-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                Dark
              </button>
              <button
                onClick={() => setTheme('auto')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  theme === 'auto'
                    ? 'bg-white dark:bg-gray-700 border-2 border-primary-600 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                Auto
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t dark:border-gray-700 pt-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white mb-4">Language & Region</h3>
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Language</label>
            <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400">
              <option>English (US)</option>
              <option>Spanish</option>
              <option>French</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time Zone</label>
            <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400">
              <option>Eastern Time (ET)</option>
              <option>Pacific Time (PT)</option>
              <option>Central Time (CT)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-6 border-t dark:border-gray-700">
        <Button variant="outline">Cancel</Button>
        <Button 
          variant="primary"
          onClick={() => toast.success('Preferences saved successfully!')}
        >
          Save Preferences
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800 dark:bg-gray-900 p-6 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white mb-2">Settings</h1>
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400">Manage your account settings and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Settings Navigation */}
          <Card className="lg:col-span-1 dark:bg-gray-800 dark:border-gray-700">
            <nav className="space-y-1">
              {settingsTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <tab.icon className="h-5 w-5" />
                  <span className="font-medium">{tab.name}</span>
                  <ChevronRightIcon className="h-4 w-4 ml-auto" />
                </button>
              ))}
            </nav>
          </Card>

          {/* Settings Content */}
          <Card className="lg:col-span-3 dark:bg-gray-800 dark:border-gray-700">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'profile' && renderProfileTab()}
              {activeTab === 'notifications' && renderNotificationsTab()}
              {activeTab === 'security' && renderSecurityTab()}
              {activeTab === 'preferences' && renderPreferencesTab()}
            </motion.div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;

