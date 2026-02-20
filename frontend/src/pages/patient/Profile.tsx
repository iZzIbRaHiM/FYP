/**
 * Patient Profile Page - BITE AI Platform
 * View and edit patient profile information
 */

import React, { useState, useEffect } from 'react';
import {
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarIcon,
  CameraIcon,
} from '@heroicons/react/24/outline';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';

const PatientProfile: React.FC = () => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    date_of_birth: '',
    emergency_contact: '',
    blood_type: '',
    allergies: '',
  });

  useEffect(() => {
    fetchProfileData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfileData = async () => {
    try {
      const response = await api.get('/accounts/profile/');
      if (response.data) {
        setProfileData({
          first_name: response.data.first_name || '',
          last_name: response.data.last_name || '',
          email: response.data.email || '',
          phone: response.data.phone || '',
          address: response.data.address || '',
          date_of_birth: response.data.date_of_birth || '',
          emergency_contact: response.data.emergency_contact || '',
          blood_type: response.data.blood_type || '',
          allergies: response.data.allergies || '',
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      await api.patch('/accounts/profile/', profileData);

      toast.success('Profile updated successfully!');
      setIsEditing(false);
      await fetchProfileData(); // Refresh the data
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">My Profile</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your personal information and preferences
          </p>
        </div>

        {/* Profile Picture */}
        <Card className="mb-6">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="h-24 w-24 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                {profileData.first_name.charAt(0)}{profileData.last_name.charAt(0)}
              </div>
              <button className="absolute bottom-0 right-0 p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-colors">
                <CameraIcon className="h-4 w-4" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {profileData.first_name} {profileData.last_name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{profileData.email}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">{user?.role}</p>
            </div>
          </div>
        </Card>

        {/* Personal Information */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Personal Information</h2>
            <Button
              variant={isEditing ? 'outline' : 'primary'}
              onClick={() => {
                if (isEditing) {
                  fetchProfileData(); // Reset data
                }
                setIsEditing(!isEditing);
              }}
            >
              {isEditing ? 'Cancel' : 'Edit'}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="First Name"
              value={profileData.first_name}
              onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
              leftIcon={<UserCircleIcon className="h-5 w-5" />}
              disabled={!isEditing}
            />

            <Input
              label="Last Name"
              value={profileData.last_name}
              onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
              leftIcon={<UserCircleIcon className="h-5 w-5" />}
              disabled={!isEditing}
            />

            <Input
              label="Email"
              type="email"
              value={profileData.email}
              onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
              leftIcon={<EnvelopeIcon className="h-5 w-5" />}
              disabled={!isEditing}
            />

            <Input
              label="Phone"
              type="tel"
              value={profileData.phone}
              onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
              leftIcon={<PhoneIcon className="h-5 w-5" />}
              disabled={!isEditing}
              placeholder="+1 234 567 8900"
            />

            <Input
              label="Date of Birth"
              type="date"
              value={profileData.date_of_birth}
              onChange={(e) => setProfileData({ ...profileData, date_of_birth: e.target.value })}
              leftIcon={<CalendarIcon className="h-5 w-5" />}
              disabled={!isEditing}
              className="md:col-span-2"
            />

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Address
              </label>
              <textarea
                value={profileData.address}
                onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                disabled={!isEditing}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                placeholder="123 Main St, City, State 12345"
              />
            </div>
          </div>
        </Card>

        {/* Medical Information */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Medical Information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Emergency Contact"
              value={profileData.emergency_contact}
              onChange={(e) => setProfileData({ ...profileData, emergency_contact: e.target.value })}
              leftIcon={<PhoneIcon className="h-5 w-5" />}
              disabled={!isEditing}
              placeholder="+1 234 567 8900"
            />

            <Input
              label="Blood Type"
              value={profileData.blood_type}
              onChange={(e) => setProfileData({ ...profileData, blood_type: e.target.value })}
              disabled={!isEditing}
              placeholder="A+, B-, O+, etc."
            />

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Allergies
              </label>
              <textarea
                value={profileData.allergies}
                onChange={(e) => setProfileData({ ...profileData, allergies: e.target.value })}
                disabled={!isEditing}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-500"
                placeholder="List any known allergies..."
              />
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end gap-3 mt-6 pt-6 border-t dark:border-gray-700">
              <Button
                variant="outline"
                onClick={() => {
                  fetchProfileData();
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default PatientProfile;
