/**
 * Medical History Page - Week 2 Implementation
 * Comprehensive patient medical information management
 */

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

// Types
interface MedicalHistory {
  id: number;
  patient: number;
  blood_type: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relationship: string;
  completed: boolean;
  last_reviewed: string | null;
  reviewed_by: number | null;
  created_at: string;
  updated_at: string;
  conditions: MedicalCondition[];
  medications: Medication[];
  allergies: Allergy[];
  surgeries: Surgery[];
}

interface MedicalCondition {
  id: number;
  name: string;
  diagnosed_date: string;
  is_current: boolean;
  // severity exists on backend; keep optional here to avoid type errors
  severity?: 'mild' | 'moderate' | 'severe';
  notes: string;
}

interface Medication {
  id: number;
  name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  // backend uses `purpose`; keep optional mapping
  reason?: string;
}

interface Allergy {
  id: number;
  allergen: string;
  severity: 'mild' | 'moderate' | 'severe' | 'life_threatening';
  reaction: string;
  diagnosed_date: string;
}

interface Surgery {
  id: number;
  procedure_name: string;
  surgery_date: string;
  hospital: string;
  surgeon: string;
  outcome?: string;
  complications?: string;
}

const MedicalHistoryPage: React.FC = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'conditions' | 'medications' | 'allergies' | 'surgeries'>('overview');
  const [editingBasicInfo, setEditingBasicInfo] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    blood_type: 'Unknown',
  });

  // Fetch medical history
  const { data: medicalHistory, isLoading } = useQuery({
    queryKey: ['medical-history'],
    queryFn: async () => {
      const endpoint = user?.role === 'patient' 
        ? '/medical-history/my-history/'
        : '/medical-history/';
      const data = await api.get(endpoint);
      // For patients, endpoint returns a single object; for dentists, list
      if (user?.role === 'patient') return data;
      // Prefer first item in paginated results
      return data?.results?.[0] || (Array.isArray(data) ? data[0] : data) || null;
    },
  });

  // Create medical history (patient)
  const createMedicalHistory = useMutation({
    mutationFn: async (payload: Partial<MedicalHistory>) => {
      return await api.post('/medical-history/', payload);
    },
    onSuccess: () => {
      toast.success('Medical history created');
      setShowCreateModal(false);
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: (err: any) => {
      const detail = err?.response?.data || 'Failed to create medical history';
      toast.error(typeof detail === 'string' ? detail : 'Failed to create medical history');
    },
  });

  // Update basic info mutation
  const updateBasicInfoMutation = useMutation({
    mutationFn: async (data: Partial<MedicalHistory>) => {
      const id = (medicalHistory as any)?.id;
      const res = await api.patch(`/medical-history/${id}/`, data);
      return res;
    },
    onSuccess: () => {
      toast.success('Medical history updated successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
      setEditingBasicInfo(false);
    },
    onError: () => {
      toast.error('Failed to update medical history');
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleUpdateBasicInfo = (data: Partial<MedicalHistory>) => {
    updateBasicInfoMutation.mutate(data);
  };

  // Add condition mutation
  const addConditionMutation = useMutation({
    mutationFn: async (data: Partial<MedicalCondition>) => {
      // Backend attaches to current user's medical history; no need to send id
      return await api.post('/medical-history/conditions/', data);
    },
    onSuccess: () => {
      toast.success('Condition added successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: () => {
      toast.error('Failed to add condition');
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleAddCondition = (data: Partial<MedicalCondition>) => {
    addConditionMutation.mutate(data);
  };

  // Add medication mutation
  const addMedicationMutation = useMutation({
    mutationFn: async (data: Partial<Medication>) => {
      return await api.post('/medical-history/medications/', data);
    },
    onSuccess: () => {
      toast.success('Medication added successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: () => {
      toast.error('Failed to add medication');
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleAddMedication = (data: Partial<Medication>) => {
    addMedicationMutation.mutate(data);
  };

  // Add allergy mutation
  const addAllergyMutation = useMutation({
    mutationFn: async (data: Partial<Allergy>) => {
      return await api.post('/medical-history/allergies/', data);
    },
    onSuccess: () => {
      toast.success('Allergy added successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: () => {
      toast.error('Failed to add allergy');
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleAddAllergy = (data: Partial<Allergy>) => {
    addAllergyMutation.mutate(data);
  };

  // Add surgery mutation
  const addSurgeryMutation = useMutation({
    mutationFn: async (data: Partial<Surgery>) => {
      return await api.post('/medical-history/surgeries/', data);
    },
    onSuccess: () => {
      toast.success('Surgery added successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: () => {
      toast.error('Failed to add surgery');
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleAddSurgery = (data: Partial<Surgery>) => {
    addSurgeryMutation.mutate(data);
  };

  // Delete item mutations
  const deleteItemMutation = useMutation({
    mutationFn: async ({ type, id }: { type: string; id: number }) => {
      await api.delete(`/medical-history/${type}/${id}/`);
    },
    onSuccess: () => {
      toast.success('Item deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['medical-history'] });
    },
    onError: () => {
      toast.error('Failed to delete item');
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!medicalHistory) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">No Medical History Found</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Please create your medical history to continue.
          </p>
          {user?.role === 'patient' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Medical History
            </button>
          )}
        </div>

        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-lg shadow">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Create Medical History</h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    value={createForm.emergency_contact_name}
                    onChange={(e) => setCreateForm({ ...createForm, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    value={createForm.emergency_contact_phone}
                    onChange={(e) => setCreateForm({ ...createForm, emergency_contact_phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Relationship</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    value={createForm.emergency_contact_relationship}
                    onChange={(e) => setCreateForm({ ...createForm, emergency_contact_relationship: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Blood Type</label>
                  <select
                    className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    value={createForm.blood_type}
                    onChange={(e) => setCreateForm({ ...createForm, blood_type: e.target.value })}
                  >
                    {['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'].map(bt => (
                      <option key={bt} value={bt}>{bt}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={() => createMedicalHistory.mutate({ ...createForm })}
                  disabled={!createForm.emergency_contact_name || !createForm.emergency_contact_phone || !createForm.emergency_contact_relationship || createMedicalHistory.isPending}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {createMedicalHistory.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Medical History</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2">
          Comprehensive medical information and health records
        </p>
        {(medicalHistory as any).last_reviewed && (
          <div className="mt-4 flex items-center gap-2 text-sm text-green-600">
            <CheckCircleIcon className="h-5 w-5" />
            <span>
              Last reviewed: {new Date((medicalHistory as any).last_reviewed).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="-mb-px flex space-x-8">
          { [
            {
              id: 'overview',
              label: 'Overview',
            },
            {
              id: 'conditions',
              label: 'Medical Conditions',
              count: (medicalHistory as any).conditions?.length || 0,
            },
            {
              id: 'medications',
              label: 'Medications',
              count: (medicalHistory as any).medications?.length || 0,
            },
            {
              id: 'allergies',
              label: 'Allergies',
              count: (medicalHistory as any).allergies?.length || 0,
            },
            {
              id: 'surgeries',
              label: 'Surgeries',
              count: (medicalHistory as any).surgeries?.length || 0,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600'
                  } px-2 py-0.5 rounded-full text-xs`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Basic Information</h2>
              {user?.role === 'patient' && !editingBasicInfo && (
                <button
                  onClick={() => setEditingBasicInfo(true)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <PencilIcon className="h-5 w-5" />
                </button>
              )}
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Blood Type</label>
                <p className="text-gray-900 dark:text-white">{(medicalHistory as any).blood_type || 'Not specified'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Emergency Contact</label>
                <p className="text-gray-900 dark:text-white">{(medicalHistory as any).emergency_contact_name || 'Not specified'}</p>
                <p className="text-gray-900 dark:text-white">{(medicalHistory as any).emergency_contact_phone || 'Not specified'}</p>
                <p className="text-gray-900 dark:text-white">{(medicalHistory as any).emergency_contact_relationship || 'Not specified'}</p>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="lg:col-span-1 grid grid-cols-2 md:grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-600 font-medium">Conditions</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">
                {(medicalHistory as any).conditions?.length || 0}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-green-600 font-medium">Medications</p>
              <p className="text-2xl font-bold text-green-900 mt-1">
                {(medicalHistory as any).medications?.filter((m: Medication) => m.is_current).length || 0}
              </p>
            </div>
            <div className="bg-red-50 rounded-lg p-4">
              <p className="text-sm text-red-600 font-medium">Allergies</p>
              <p className="text-2xl font-bold text-red-900 mt-1">
                {(medicalHistory as any).allergies?.length || 0}
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-sm text-purple-600 font-medium">Surgeries</p>
              <p className="text-2xl font-bold text-purple-900 mt-1">
                {(medicalHistory as any).surgeries?.length || 0}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'conditions' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Medical Conditions</h2>
            {user?.role === 'patient' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <PlusIcon className="h-5 w-5" />
                Add Condition
              </button>
            )}
          </div>
          <div className="divide-y divide-gray-200">
            {(medicalHistory as any).conditions && (medicalHistory as any).conditions.length > 0 ? (
              (medicalHistory as any).conditions.map((condition: MedicalCondition) => (
                <div key={condition.id} className="p-6 hover:bg-gray-50 dark:bg-gray-800">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{condition.name}</h3>
                        {condition.is_current && (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Diagnosed: {condition.diagnosed_date ? new Date(condition.diagnosed_date).toLocaleDateString() : 'N/A'}
                      </p>
                      {condition.notes && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                          <span className="font-medium">Notes:</span> {condition.notes}
                        </p>
                      )}
                    </div>
                    {user?.role === 'patient' && (
                      <button
                        onClick={() => deleteItemMutation.mutate({ type: 'conditions', id: condition.id })}
                        className="text-red-600 hover:text-red-700"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">No medical conditions recorded</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'medications' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Medications</h2>
            {user?.role === 'patient' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <PlusIcon className="h-5 w-5" />
                Add Medication
              </button>
            )}
          </div>
          <div className="divide-y divide-gray-200">
            {(medicalHistory as any).medications && (medicalHistory as any).medications.length > 0 ? (
              (medicalHistory as any).medications.map((medication: Medication) => (
                <div key={medication.id} className="p-6 hover:bg-gray-50 dark:bg-gray-800">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{medication.name}</h3>
                        {medication.is_current && (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Dosage:</span> {medication.dosage}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Frequency:</span> {medication.frequency}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Started:</span>{' '}
                          {medication.start_date ? new Date(medication.start_date).toLocaleDateString() : 'N/A'}
                        </p>
                        {medication.end_date && (
                          <p className="text-gray-600 dark:text-gray-300">
                            <span className="font-medium">Ended:</span>{' '}
                            {new Date(medication.end_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      {medication.reason && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                          <span className="font-medium">Reason:</span> {medication.reason}
                        </p>
                      )}
                    </div>
                    {user?.role === 'patient' && (
                      <button
                        onClick={() => deleteItemMutation.mutate({ type: 'medications', id: medication.id })}
                        className="text-red-600 hover:text-red-700"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">No medications recorded</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'allergies' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Allergies</h2>
            {user?.role === 'patient' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <PlusIcon className="h-5 w-5" />
                Add Allergy
              </button>
            )}
          </div>
          <div className="divide-y divide-gray-200">
            {(medicalHistory as any).allergies && (medicalHistory as any).allergies.length > 0 ? (
              (medicalHistory as any).allergies.map((allergy: Allergy) => (
                <div key={allergy.id} className="p-6 hover:bg-gray-50 dark:bg-gray-800">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{allergy.allergen}</h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            allergy.severity === 'severe'
                              ? 'bg-red-100 text-red-800'
                              : allergy.severity === 'moderate'
                              ? 'bg-yellow-100 text-yellow-800'
                              : allergy.severity === 'life_threatening'
                              ? 'bg-red-200 text-red-900'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {allergy.severity}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                        <span className="font-medium">Reaction:</span> {allergy.reaction}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Diagnosed: {allergy.diagnosed_date ? new Date(allergy.diagnosed_date).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    {user?.role === 'patient' && (
                      <button
                        onClick={() => deleteItemMutation.mutate({ type: 'allergies', id: allergy.id })}
                        className="text-red-600 hover:text-red-700"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">No allergies recorded</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'surgeries' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Surgical History</h2>
            {user?.role === 'patient' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <PlusIcon className="h-5 w-5" />
                Add Surgery
              </button>
            )}
          </div>
          <div className="divide-y divide-gray-200">
            {(medicalHistory as any).surgeries && (medicalHistory as any).surgeries.length > 0 ? (
              (medicalHistory as any).surgeries.map((surgery: Surgery) => (
                <div key={surgery.id} className="p-6 hover:bg-gray-50 dark:bg-gray-800">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">{surgery.procedure_name}</h3>
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Date:</span>{' '}
                          {surgery.surgery_date ? new Date(surgery.surgery_date).toLocaleDateString() : 'N/A'}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Hospital:</span> {surgery.hospital}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Surgeon:</span> {surgery.surgeon}
                        </p>
                        {surgery.outcome && (
                          <p className="text-gray-600 dark:text-gray-300">
                            <span className="font-medium">Outcome:</span> {surgery.outcome}
                          </p>
                        )}
                      </div>
                      {surgery.complications && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                          <span className="font-medium">Complications:</span> {surgery.complications}
                        </p>
                      )}
                    </div>
                    {user?.role === 'patient' && (
                      <button
                        onClick={() => deleteItemMutation.mutate({ type: 'surgeries', id: surgery.id })}
                        className="text-red-600 hover:text-red-700"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">No surgeries recorded</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalHistoryPage;

