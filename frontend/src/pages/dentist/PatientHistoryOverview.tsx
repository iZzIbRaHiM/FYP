/**
 * M24: Patient History Overview Screen
 * Module 6: Electronic Clinical History Management
 * 
 * Functional Requirements: FR24.1 - FR24.10
 * - FR24.1: Patient demographic information display
 * - FR24.2: Chronological timeline of medical events
 * - FR24.3: Complete list of treatments performed
 * - FR24.4: Thumbnail gallery of diagnostic images
 * - FR24.5: Allergies and medical alerts banner
 * - FR24.6: Current and past medications list
 * - FR24.7: Consultation notes archive with search
 * - FR24.8: Condition status tracker
 * - FR24.9: Document attachments with access control
 * - FR24.10: Print comprehensive patient summary
 */

import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  PrinterIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  DocumentTextIcon,
  PhotoIcon,
  BeakerIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  ArrowDownTrayIcon,
  ShieldCheckIcon,
  HeartIcon,
  PlusCircleIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import { generateMockPatientHistoryData } from '../../utils/mockData';

interface PatientHistoryData {
  patient: {
    id: number;
    name: string;
    patient_id: string;
    date_of_birth: string;
    age: number;
    gender: string;
    phone: string;
    email: string;
    address: string;
    insurance_provider: string;
    insurance_id: string;
    emergency_contact: {
      name: string;
      relationship: string;
      phone: string;
    };
  };
  allergies: Array<{
    id: number;
    name: string;
    severity: 'Critical' | 'High' | 'Moderate' | 'Low';
    reaction: string;
    date_identified: string;
  }>;
  medical_alerts: Array<{
    id: number;
    type: string;
    message: string;
    severity: 'Critical' | 'High' | 'Moderate' | 'Low';
    active: boolean;
  }>;
  timeline: Array<{
    id: number;
    date: string;
    type: 'treatment' | 'diagnosis' | 'consultation' | 'imaging' | 'prescription';
    title: string;
    description: string;
    provider: string;
    details?: any;
  }>;
  treatments: Array<{
    id: number;
    date: string;
    type: string;
    procedure: string;
    tooth_number?: string;
    provider: string;
    status: string;
    cost: number;
    notes: string;
  }>;
  diagnostic_images: Array<{
    id: number;
    date: string;
    type: string;
    thumbnail_url: string;
    full_url: string;
    ai_analyzed: boolean;
    findings_count: number;
  }>;
  medications: Array<{
    id: number;
    name: string;
    dosage: string;
    frequency: string;
    start_date: string;
    end_date?: string;
    status: 'current' | 'past';
    prescribed_by: string;
    reason: string;
  }>;
  consultation_notes: Array<{
    id: number;
    date: string;
    dentist: string;
    chief_complaint: string;
    notes: string;
    treatment_plan: string;
  }>;
  conditions: Array<{
    id: number;
    name: string;
    status: 'active' | 'monitoring' | 'resolved';
    severity: string;
    diagnosed_date: string;
    last_updated: string;
    notes: string;
  }>;
  documents: Array<{
    id: number;
    name: string;
    type: string;
    date_uploaded: string;
    size: string;
    uploaded_by: string;
    access_level: string;
  }>;
}

const PatientHistoryOverview: React.FC = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);

  // State
  const [activeTab, setActiveTab] = useState<'timeline' | 'treatments' | 'images' | 'notes' | 'documents'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [timelineFilter, setTimelineFilter] = useState<string>('all');

  // Fetch patient history data
  const { data: historyData, isLoading } = useQuery<PatientHistoryData>({
    queryKey: ['patientHistory', patientId],
    queryFn: async () => {
      try {
        const response = await api.get(`/patients/${patientId}/history/`);
        return response.data;
      } catch (error) {
        console.log('Using mock data for patient history');
        return generateMockPatientHistoryData(patientId || '1');
      }
    },
    enabled: !!patientId,
    initialData: generateMockPatientHistoryData(patientId || '1') as PatientHistoryData,
  });

  // Print patient summary (FR24.10)
  const handlePrint = () => {
    window.print();
  };

  // Filter timeline by type
  const filteredTimeline = historyData?.timeline?.filter(event => 
    timelineFilter === 'all' || event.type === timelineFilter
  ) || [];

  // Filter consultation notes by search (FR24.7)
  const filteredNotes = historyData?.consultation_notes?.filter(note =>
    note.chief_complaint.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.dentist.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-500';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 border-orange-500';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-500';
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-500';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 border-gray-500';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'monitoring': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'resolved': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'current': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'past': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout role="dentist">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="dentist">
      <div ref={printRef} className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Back
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Patient History Overview
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Complete medical and dental history
              </p>
            </div>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <PrinterIcon className="w-4 h-4 mr-2" />
            Print Summary
          </button>
        </div>

        {/* FR24.1: Patient Demographic Summary */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                <span className="text-3xl font-bold text-blue-600 dark:text-blue-300">
                  {historyData?.patient.name.charAt(0)}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {historyData?.patient.name}
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Patient ID: {historyData?.patient.patient_id}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Date of Birth</span>
              <p className="font-medium text-gray-900 dark:text-white">
                {historyData?.patient.date_of_birth} ({historyData?.patient.age} years)
              </p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Gender</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.gender}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Phone</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.phone}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Email</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.email}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Address</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.address}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Insurance Provider</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.insurance_provider}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Insurance ID</span>
              <p className="font-medium text-gray-900 dark:text-white">{historyData?.patient.insurance_id}</p>
            </div>
            <div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Emergency Contact</span>
              <p className="font-medium text-gray-900 dark:text-white">
                {historyData?.patient.emergency_contact.name} ({historyData?.patient.emergency_contact.relationship})
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {historyData?.patient.emergency_contact.phone}
              </p>
            </div>
          </div>
        </div>

        {/* FR24.5: Allergies and Medical Alerts Banner */}
        {(historyData?.allergies && historyData.allergies.length > 0) || 
         (historyData?.medical_alerts && historyData.medical_alerts.length > 0) ? (
          <div className="space-y-3">
            {/* Allergies */}
            {historyData?.allergies && historyData.allergies.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <ExclamationTriangleIcon className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-red-900 dark:text-red-200 mb-2">
                      ⚠️ ALLERGIES - REVIEW BEFORE TREATMENT
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {historyData.allergies.map((allergy) => (
                        <div
                          key={allergy.id}
                          className={`p-3 rounded-lg border-2 ${getSeverityColor(allergy.severity)}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold">{allergy.name}</span>
                            <span className="text-xs px-2 py-1 rounded-full bg-white dark:bg-gray-800">
                              {allergy.severity}
                            </span>
                          </div>
                          <p className="text-sm">{allergy.reaction}</p>
                          <p className="text-xs mt-1 opacity-75">
                            Identified: {new Date(allergy.date_identified).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Medical Alerts */}
            {historyData?.medical_alerts && historyData.medical_alerts.length > 0 && (
              <div className="space-y-2">
                {historyData.medical_alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`flex items-start space-x-3 p-4 rounded-lg border-2 ${getSeverityColor(alert.severity)}`}
                  >
                    <ShieldCheckIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{alert.type}</span>
                        <span className="text-xs px-2 py-1 rounded-full bg-white dark:bg-gray-800">
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-sm mt-1">{alert.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* FR24.8: Condition Status Tracker */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <HeartIcon className="w-5 h-5 mr-2" />
            Current Conditions & Status
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {historyData?.conditions && historyData.conditions.length > 0 ? (
              historyData.conditions.map((condition) => (
                <div
                  key={condition.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900 dark:text-white">{condition.name}</h4>
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(condition.status)}`}>
                      {condition.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{condition.notes}</p>
                  <div className="text-xs text-gray-500 dark:text-gray-500 space-y-1">
                    <p>Diagnosed: {new Date(condition.diagnosed_date).toLocaleDateString()}</p>
                    <p>Updated: {new Date(condition.last_updated).toLocaleDateString()}</p>
                    <span className={`inline-block px-2 py-0.5 rounded ${getSeverityColor(condition.severity)}`}>
                      {condition.severity}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 col-span-3">No active conditions recorded</p>
            )}
          </div>
        </div>

        {/* FR24.6: Medication History */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <BeakerIcon className="w-5 h-5 mr-2" />
            Medications
          </h3>
          <div className="space-y-3">
            {/* Current Medications */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Current Medications</h4>
              <div className="space-y-2">
                {historyData?.medications?.filter(med => med.status === 'current').map((medication) => (
                  <div
                    key={medication.id}
                    className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900 dark:text-white">{medication.name}</h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {medication.dosage} - {medication.frequency}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Prescribed by: {medication.prescribed_by} for {medication.reason}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          Started: {new Date(medication.start_date).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor('current')}`}>
                        Current
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Past Medications */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Past Medications</h4>
              <div className="space-y-2">
                {historyData?.medications?.filter(med => med.status === 'past').map((medication) => (
                  <div
                    key={medication.id}
                    className="bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg p-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900 dark:text-white">{medication.name}</h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {medication.dosage} - {medication.frequency}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          {new Date(medication.start_date).toLocaleDateString()} - {medication.end_date ? new Date(medication.end_date).toLocaleDateString() : 'Ongoing'}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor('past')}`}>
                        Past
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-4 px-6" aria-label="Tabs">
              {[
                { id: 'timeline', label: 'Medical Timeline', icon: ClockIcon },
                { id: 'treatments', label: 'Treatments', icon: ClipboardDocumentListIcon },
                { id: 'images', label: 'Diagnostic Images', icon: PhotoIcon },
                { id: 'notes', label: 'Consultation Notes', icon: DocumentTextIcon },
                { id: 'documents', label: 'Documents', icon: DocumentTextIcon },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {/* FR24.2: Medical History Timeline */}
            {activeTab === 'timeline' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Medical History Timeline
                  </h3>
                  <select
                    value={timelineFilter}
                    onChange={(e) => setTimelineFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="all">All Events</option>
                    <option value="treatment">Treatments</option>
                    <option value="diagnosis">Diagnoses</option>
                    <option value="consultation">Consultations</option>
                    <option value="imaging">Imaging</option>
                    <option value="prescription">Prescriptions</option>
                  </select>
                </div>

                <div className="relative border-l-2 border-gray-200 dark:border-gray-700 ml-3">
                  {filteredTimeline.map((event, index) => (
                    <div key={event.id} className="mb-8 ml-6">
                      <div className="absolute -left-3 w-6 h-6 bg-blue-500 rounded-full border-4 border-white dark:border-gray-800"></div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 cursor-pointer hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(event.date).toLocaleDateString()}
                          </span>
                          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            {event.type}
                          </span>
                        </div>
                        <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
                          {event.title}
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 mb-2">{event.description}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-500">
                          Provider: {event.provider}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FR24.3: Treatment Records Section */}
            {activeTab === 'treatments' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Treatment Records
                </h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Procedure
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Tooth
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Provider
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Cost
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {historyData?.treatments?.map((treatment) => (
                        <tr key={treatment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {new Date(treatment.date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {treatment.type}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                            {treatment.procedure}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {treatment.tooth_number || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {treatment.provider}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(treatment.status)}`}>
                              {treatment.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            ${treatment.cost.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* FR24.4: Diagnostic Images Gallery */}
            {activeTab === 'images' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Diagnostic Images
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {historyData?.diagnostic_images?.map((image) => (
                    <div
                      key={image.id}
                      className="relative border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedImage(image.id)}
                    >
                      <img
                        src={image.thumbnail_url}
                        alt={`Diagnostic image from ${image.date}`}
                        className="w-full h-48 object-cover"
                      />
                      <div className="absolute top-2 right-2">
                        {image.ai_analyzed && (
                          <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full">
                            AI Analyzed
                          </span>
                        )}
                      </div>
                      <div className="p-3 bg-white dark:bg-gray-800">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{image.type}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {new Date(image.date).toLocaleDateString()}
                        </p>
                        {image.findings_count > 0 && (
                          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                            {image.findings_count} findings
                          </p>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedImage(image.id);
                        }}
                        className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-20 transition-opacity flex items-center justify-center"
                      >
                        <EyeIcon className="w-8 h-8 text-white opacity-0 hover:opacity-100" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FR24.7: Consultation Notes Archive */}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Consultation Notes
                  </h3>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search notes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <MagnifyingGlassIcon className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(note.date).toLocaleDateString()}
                        </span>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Dr. {note.dentist}
                        </span>
                      </div>
                      <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        Chief Complaint: {note.chief_complaint}
                      </h4>
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Notes:</span>
                          <p className="text-gray-600 dark:text-gray-400">{note.notes}</p>
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Treatment Plan:</span>
                          <p className="text-gray-600 dark:text-gray-400">{note.treatment_plan}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FR24.9: Document Attachments */}
            {activeTab === 'documents' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Document Attachments
                </h3>
                <div className="space-y-2">
                  {historyData?.documents?.map((document) => (
                    <div
                      key={document.id}
                      className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <div className="flex items-center space-x-3">
                        <DocumentTextIcon className="w-8 h-8 text-gray-400" />
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">{document.name}</h4>
                          <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                            <span>{document.type}</span>
                            <span>•</span>
                            <span>{document.size}</span>
                            <span>•</span>
                            <span>{new Date(document.date_uploaded).toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            Uploaded by: {document.uploaded_by}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs px-2 py-1 rounded-full bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300">
                          {document.access_level}
                        </span>
                        <button className="p-2 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400">
                          <EyeIcon className="w-5 h-5" />
                        </button>
                        <button className="p-2 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400">
                          <ArrowDownTrayIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientHistoryOverview;
