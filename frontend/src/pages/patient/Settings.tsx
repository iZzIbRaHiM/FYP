/**
 * Patient Settings Page - BITE AI Platform
 * Manage account settings, preferences, and privacy options
 */

import React, { useState, useEffect } from 'react';
import { 
  BellIcon, 
  ShieldCheckIcon, 
  KeyIcon, 
  GlobeAltIcon,
  MoonIcon,
  SunIcon,
  EnvelopeIcon,
  DevicePhoneMobileIcon,
} from '@heroicons/react/24/outline';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import useThemeStore from '../../store/themeStore';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface SettingsData {
  notifications: {
    email: boolean;
    sms: boolean;
    appointments: boolean;
    diagnoses: boolean;
    messages: boolean;
    reports: boolean;
  };
  privacy: {
    profile_visibility: 'public' | 'private';
    share_data_for_research: boolean;
  };
  language: string;
}

const PatientSettings: React.FC = () => {
  const { theme, setTheme } = useThemeStore();
  const [loading, setLoading] = useState(false);
  const [passwordChange, setPasswordChange] = useState({
    old_password: '',
    new_password: '',
    new_password_confirm: '',
  });
  
  const [settings, setSettings] = useState<SettingsData>({
    notifications: {
      email: true,
      sms: false,
      appointments: true,
      diagnoses: true,
      messages: true,
      reports: true,
    },
    privacy: {
      profile_visibility: 'private',
      share_data_for_research: false,
    },
    language: 'en',
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/accounts/settings/');
      if (response.data) {
        setSettings(response.data);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const handleNotificationToggle = (key: keyof SettingsData['notifications']) => {
    setSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      },
    }));
  };

  const handlePrivacyToggle = (key: keyof SettingsData['privacy']) => {
    setSettings(prev => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [key]: typeof prev.privacy[key] === 'boolean' ? !prev.privacy[key] : prev.privacy[key],
      },
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      await api.patch('/accounts/settings/', settings);
      toast.success('Settings saved successfully');
    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordChange.new_password !== passwordChange.new_password_confirm) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      setLoading(true);
      await api.post('/accounts/change-password/', {
        old_password: passwordChange.old_password,
        new_password: passwordChange.new_password,
        new_password_confirm: passwordChange.new_password_confirm,
      });
      toast.success('Password changed successfully');
      setPasswordChange({
        old_password: '',
        new_password: '',
        new_password_confirm: '',
      });
    } catch (error: any) {
      console.error('Error changing password:', error);
      toast.error(error.response?.data?.old_password || error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage your account preferences and settings
          </p>
        </div>

        {/* Appearance */}
        <Card>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              {theme === 'dark' ? (
                <MoonIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              ) : (
                <SunIcon className="h-6 w-6 text-primary-600" />
              )}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Appearance</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Customize how BITE AI looks for you</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Dark Mode</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {theme === 'dark' ? 'Dark mode is enabled' : 'Light mode is enabled'}
                </p>
              </div>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  theme === 'dark' ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </Card>

        {/* Notifications */}
        <Card>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <BellIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Notifications</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Manage how you receive notifications</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Notification Channels */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Notification Channels</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <EnvelopeIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Receive notifications via email</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleNotificationToggle('email')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.notifications.email ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.notifications.email ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <DevicePhoneMobileIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">SMS Notifications</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Receive notifications via text message</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleNotificationToggle('sms')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.notifications.sms ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.notifications.sms ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Notification Types */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Notification Types</h3>
                <div className="space-y-2">
                  {Object.entries({
                    appointments: 'Appointment reminders and updates',
                    diagnoses: 'Diagnosis results and AI analysis',
                    messages: 'New messages from dentists',
                    reports: 'Report generation and availability',
                  }).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between p-2">
                      <p className="text-sm text-gray-700 dark:text-gray-300">{label}</p>
                      <button
                        onClick={() => handleNotificationToggle(key as keyof SettingsData['notifications'])}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          settings.notifications[key as keyof SettingsData['notifications']] 
                            ? 'bg-primary-600' 
                            : 'bg-gray-200 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            settings.notifications[key as keyof SettingsData['notifications']] 
                              ? 'translate-x-5' 
                              : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Privacy & Security */}
        <Card>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <ShieldCheckIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Privacy & Security</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Control your data and privacy settings</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Profile Visibility</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {settings.privacy.profile_visibility === 'public' ? 'Public' : 'Private'}
                  </p>
                </div>
                <button
                  onClick={() => handlePrivacyToggle('profile_visibility')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.privacy.profile_visibility === 'public' ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.privacy.profile_visibility === 'public' ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Share Data for Research</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Help improve AI accuracy (anonymized)</p>
                </div>
                <button
                  onClick={() => handlePrivacyToggle('share_data_for_research')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.privacy.share_data_for_research ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.privacy.share_data_for_research ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </Card>

        {/* Change Password */}
        <Card>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <KeyIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Change Password</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Update your password to keep your account secure</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                value={passwordChange.old_password}
                onChange={(e) => setPasswordChange({...passwordChange, old_password: e.target.value})}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={passwordChange.new_password}
                onChange={(e) => setPasswordChange({...passwordChange, new_password: e.target.value})}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={passwordChange.new_password_confirm}
                onChange={(e) => setPasswordChange({...passwordChange, new_password_confirm: e.target.value})}
                required
              />
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                disabled={loading || !passwordChange.old_password || !passwordChange.new_password}
              >
                Change Password
              </Button>
            </form>
          </div>
        </Card>

        {/* Language */}
        <Card>
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <GlobeAltIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Language & Region</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Set your preferred language</p>
              </div>
            </div>

            <select
              value={settings.language}
              onChange={(e) => setSettings({...settings, language: e.target.value})}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="ar">العربية</option>
            </select>
          </div>
        </Card>

        {/* Save Button */}
        <div className="flex gap-3">
          <Button
            variant="primary"
            onClick={handleSaveSettings}
            loading={loading}
            disabled={loading}
          >
            Save All Settings
          </Button>
          <Button
            variant="ghost"
            onClick={fetchSettings}
            disabled={loading}
          >
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PatientSettings;
