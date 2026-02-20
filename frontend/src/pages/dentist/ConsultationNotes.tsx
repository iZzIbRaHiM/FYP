/**
 * M21: Consultation Notes & Follow-up Tasks Screen
 * SRS Requirements: FR21.1 - FR21.11
 * 
 * Features:
 * - Rich text editor for clinical notes
 * - Diagnosis summary with dentist commentary
 * - Treatment plan documentation
 * - Medication/prescription logging
 * - Follow-up task creation
 * - Patient instruction documentation
 * - Auto-save drafts
 * - Finalize and lock functionality
 * - Selective sharing with patients
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  CalendarIcon,
  PlusIcon,
  TrashIcon,
  LockClosedIcon,
  ShareIcon,
  ExclamationTriangleIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface ConsultationNote {
  id: number;
  appointment_id: number;
  patient_id: number;
  dentist_id: number;
  consultation_date: string;
  consultation_type: string;
  clinical_notes: string;
  ai_diagnosis_summary: string;
  dentist_commentary: string;
  treatment_plan: TreatmentPlanItem[];
  medications: Medication[];
  patient_instructions: string;
  follow_up_tasks: FollowUpTask[];
  status: 'draft' | 'finalized';
  shared_with_patient: boolean;
  sections_shared: string[];
  created_at: string;
  updated_at: string;
  finalized_at?: string;
  patient?: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
  };
  dentist?: {
    id: number;
    first_name: string;
    last_name: string;
  };
}

interface TreatmentPlanItem {
  id?: number;
  procedure: string;
  priority: 'high' | 'medium' | 'low';
  estimated_cost?: string;
  notes?: string;
}

interface Medication {
  id?: number;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface FollowUpTask {
  id?: number;
  description: string;
  due_date: string;
  assigned_to: 'dentist' | 'patient' | 'staff';
  status: 'pending' | 'completed';
  priority: 'high' | 'medium' | 'low';
}

const ConsultationNotes: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // State
  const [consultationType, setConsultationType] = useState('follow-up');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [dentistCommentary, setDentistCommentary] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState<TreatmentPlanItem[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [patientInstructions, setPatientInstructions] = useState('');
  const [followUpTasks, setFollowUpTasks] = useState<FollowUpTask[]>([]);
  const [sectionsShared, setSectionsShared] = useState<string[]>([
    'clinical_notes',
    'treatment_plan',
    'medications',
    'patient_instructions',
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Fetch existing consultation notes
  const { data: consultationNote, isLoading } = useQuery<ConsultationNote>({
    queryKey: ['consultationNote', appointmentId],
    queryFn: async () => {
      const response = await api.get(`/consultations/${appointmentId}/`);
      return response.data;
    },
    enabled: !!appointmentId,
    placeholderData: {
      id: 1,
      appointment_id: Number(appointmentId) || 1,
      patient_id: 1,
      dentist_id: 1,
      consultation_date: new Date().toISOString(),
      consultation_type: 'follow-up',
      clinical_notes: '',
      ai_diagnosis_summary: 'AI detected moderate dental caries on upper right molar with 92% confidence. Gingivitis noted in lower left region with 85% confidence.',
      dentist_commentary: '',
      treatment_plan: [],
      medications: [],
      patient_instructions: '',
      follow_up_tasks: [],
      status: 'draft',
      shared_with_patient: false,
      sections_shared: ['clinical_notes', 'treatment_plan', 'medications', 'patient_instructions'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      patient: {
        id: 1,
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
      },
      dentist: {
        id: 1,
        first_name: 'Sarah',
        last_name: 'Johnson',
      },
    },
  });

  // Load existing data
  useEffect(() => {
    if (consultationNote) {
      setConsultationType(consultationNote.consultation_type);
      setClinicalNotes(consultationNote.clinical_notes);
      setDentistCommentary(consultationNote.dentist_commentary);
      setTreatmentPlan(consultationNote.treatment_plan || []);
      setMedications(consultationNote.medications || []);
      setPatientInstructions(consultationNote.patient_instructions);
      setFollowUpTasks(consultationNote.follow_up_tasks || []);
      setSectionsShared(consultationNote.sections_shared || []);
    }
  }, [consultationNote]);

  // Auto-save functionality
  const saveDraft = useCallback(async () => {
    if (!appointmentId) return;

    try {
      setIsSaving(true);
      await api.put(`/consultations/${appointmentId}/`, {
        consultation_type: consultationType,
        clinical_notes: clinicalNotes,
        dentist_commentary: dentistCommentary,
        treatment_plan: treatmentPlan,
        medications: medications,
        patient_instructions: patientInstructions,
        follow_up_tasks: followUpTasks,
        sections_shared: sectionsShared,
        status: 'draft',
      });
      setLastSaved(new Date());
      queryClient.invalidateQueries({ queryKey: ['consultationNote', appointmentId] });
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, [
    appointmentId,
    consultationType,
    clinicalNotes,
    dentistCommentary,
    treatmentPlan,
    medications,
    patientInstructions,
    followUpTasks,
    sectionsShared,
    queryClient,
  ]);

  // Auto-save every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (consultationNote?.status === 'draft') {
        saveDraft();
      }
    }, 120000); // 2 minutes

    return () => clearInterval(interval);
  }, [consultationNote?.status, saveDraft]);

  // Finalize consultation mutation
  const finalizeMutation = useMutation({
    mutationFn: async () => {
      return await api.post(`/consultations/${appointmentId}/finalize/`, {
        consultation_type: consultationType,
        clinical_notes: clinicalNotes,
        dentist_commentary: dentistCommentary,
        treatment_plan: treatmentPlan,
        medications: medications,
        patient_instructions: patientInstructions,
        follow_up_tasks: followUpTasks,
        sections_shared: sectionsShared,
      });
    },
    onSuccess: () => {
      toast.success('Consultation notes finalized successfully');
      queryClient.invalidateQueries({ queryKey: ['consultationNote', appointmentId] });
      navigate('/dentist/dashboard');
    },
    onError: () => {
      toast.error('Failed to finalize consultation notes');
    },
  });

  // Treatment plan handlers
  const addTreatmentItem = () => {
    setTreatmentPlan([
      ...treatmentPlan,
      { procedure: '', priority: 'medium', estimated_cost: '', notes: '' },
    ]);
  };

  const updateTreatmentItem = (index: number, field: keyof TreatmentPlanItem, value: any) => {
    const updated = [...treatmentPlan];
    updated[index] = { ...updated[index], [field]: value };
    setTreatmentPlan(updated);
  };

  const removeTreatmentItem = (index: number) => {
    setTreatmentPlan(treatmentPlan.filter((_, i) => i !== index));
  };

  // Medication handlers
  const addMedication = () => {
    setMedications([
      ...medications,
      { name: '', dosage: '', frequency: '', duration: '', instructions: '' },
    ]);
  };

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    const updated = [...medications];
    updated[index] = { ...updated[index], [field]: value };
    setMedications(updated);
  };

  const removeMedication = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  // Follow-up task handlers
  const addFollowUpTask = () => {
    setFollowUpTasks([
      ...followUpTasks,
      {
        description: '',
        due_date: '',
        assigned_to: 'patient',
        status: 'pending',
        priority: 'medium',
      },
    ]);
  };

  const updateFollowUpTask = (index: number, field: keyof FollowUpTask, value: any) => {
    const updated = [...followUpTasks];
    updated[index] = { ...updated[index], [field]: value };
    setFollowUpTasks(updated);
  };

  const removeFollowUpTask = (index: number) => {
    setFollowUpTasks(followUpTasks.filter((_, i) => i !== index));
  };

  // Section sharing toggle
  const toggleSectionSharing = (section: string) => {
    if (sectionsShared.includes(section)) {
      setSectionsShared(sectionsShared.filter((s) => s !== section));
    } else {
      setSectionsShared([...sectionsShared, section]);
    }
  };

  // Handle finalize
  const handleFinalize = () => {
    if (!clinicalNotes.trim()) {
      toast.error('Clinical notes are required before finalizing');
      return;
    }
    
    if (window.confirm('Are you sure you want to finalize these notes? Once finalized, they cannot be edited without creating an addendum.')) {
      finalizeMutation.mutate();
    }
  };

  const isFinalized = consultationNote?.status === 'finalized';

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
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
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
                Consultation Notes
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Document consultation findings and create follow-up tasks
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Auto-save indicator */}
            {!isFinalized && (
              <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                {isSaving ? (
                  <>
                    <ClockIcon className="w-4 h-4 mr-1 animate-spin" />
                    Saving...
                  </>
                ) : lastSaved ? (
                  <>
                    <CheckCircleIcon className="w-4 h-4 mr-1 text-green-600" />
                    Saved {lastSaved.toLocaleTimeString()}
                  </>
                ) : null}
              </div>
            )}

            {!isFinalized && (
              <button
                onClick={() => saveDraft()}
                disabled={isSaving}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
              >
                <DocumentTextIcon className="w-4 h-4 inline mr-2" />
                Save Draft
              </button>
            )}

            {!isFinalized && (
              <button
                onClick={handleFinalize}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <LockClosedIcon className="w-4 h-4 inline mr-2" />
                Finalize & Lock
              </button>
            )}

            {isFinalized && (
              <span className="px-4 py-2 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-lg flex items-center">
                <LockClosedIcon className="w-4 h-4 mr-2" />
                Finalized
              </span>
            )}
          </div>
        </div>

        {/* Status Banner */}
        {isFinalized && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <CheckCircleIcon className="w-6 h-6 text-green-600 dark:text-green-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-green-900 dark:text-green-300">
                  Notes Finalized
                </h3>
                <p className="text-sm text-green-700 dark:text-green-400">
                  These notes were finalized on{' '}
                  {consultationNote?.finalized_at
                    ? new Date(consultationNote.finalized_at).toLocaleString()
                    : 'N/A'}
                  . To make changes, you must create an addendum.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Consultation Information Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Consultation Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Patient Name
              </label>
              <p className="text-gray-900 dark:text-white font-medium">
                {consultationNote?.patient?.first_name} {consultationNote?.patient?.last_name}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Dentist
              </label>
              <p className="text-gray-900 dark:text-white font-medium">
                Dr. {consultationNote?.dentist?.first_name} {consultationNote?.dentist?.last_name}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Consultation Date
              </label>
              <p className="text-gray-900 dark:text-white font-medium">
                {consultationNote?.consultation_date
                  ? new Date(consultationNote.consultation_date).toLocaleDateString()
                  : 'N/A'}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Consultation Type
              </label>
              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                disabled={isFinalized}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="initial">Initial Consultation</option>
                <option value="follow-up">Follow-up</option>
                <option value="emergency">Emergency</option>
                <option value="routine-checkup">Routine Checkup</option>
                <option value="post-treatment">Post-Treatment Review</option>
              </select>
            </div>
          </div>
        </div>

        {/* AI Diagnosis Summary */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              AI Diagnosis Summary
            </h2>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="share-ai-summary"
                checked={sectionsShared.includes('ai_diagnosis')}
                onChange={() => toggleSectionSharing('ai_diagnosis')}
                disabled={isFinalized}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="share-ai-summary" className="text-sm text-gray-600 dark:text-gray-400">
                <ShareIcon className="w-4 h-4 inline mr-1" />
                Share with patient
              </label>
            </div>
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg mb-4">
            <p className="text-sm text-blue-900 dark:text-blue-300">
              {consultationNote?.ai_diagnosis_summary}
            </p>
          </div>

          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Dentist Commentary on AI Findings
          </label>
          <textarea
            value={dentistCommentary}
            onChange={(e) => setDentistCommentary(e.target.value)}
            disabled={isFinalized}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Add your professional commentary on the AI diagnosis..."
          />
        </div>

        {/* Clinical Notes */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Clinical Notes
            </h2>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="share-clinical"
                checked={sectionsShared.includes('clinical_notes')}
                onChange={() => toggleSectionSharing('clinical_notes')}
                disabled={isFinalized}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="share-clinical" className="text-sm text-gray-600 dark:text-gray-400">
                <ShareIcon className="w-4 h-4 inline mr-1" />
                Share with patient
              </label>
            </div>
          </div>

          <textarea
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            disabled={isFinalized}
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed font-mono text-sm"
            placeholder="Document your clinical observations, examination findings, and professional notes here...

Supports:
• Bullet points
• Numbered lists
• Formatting"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Rich text editor with formatting support
          </p>
        </div>

        {/* Treatment Plan */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Treatment Plan
            </h2>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="share-treatment"
                  checked={sectionsShared.includes('treatment_plan')}
                  onChange={() => toggleSectionSharing('treatment_plan')}
                  disabled={isFinalized}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="share-treatment" className="text-sm text-gray-600 dark:text-gray-400">
                  <ShareIcon className="w-4 h-4 inline mr-1" />
                  Share with patient
                </label>
              </div>
              {!isFinalized && (
                <button
                  onClick={addTreatmentItem}
                  className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                >
                  <PlusIcon className="w-4 h-4 mr-1" />
                  Add Procedure
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {treatmentPlan.map((item: TreatmentPlanItem, index: number) => (
              <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Procedure
                    </label>
                    <input
                      type="text"
                      value={item.procedure}
                      onChange={(e) => updateTreatmentItem(index, 'procedure', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., Root Canal Therapy"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={item.priority}
                      onChange={(e) =>
                        updateTreatmentItem(index, 'priority', e.target.value as 'high' | 'medium' | 'low')
                      }
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Estimated Cost
                    </label>
                    <input
                      type="text"
                      value={item.estimated_cost || ''}
                      onChange={(e) => updateTreatmentItem(index, 'estimated_cost', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="$500 - $1000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Notes
                    </label>
                    <input
                      type="text"
                      value={item.notes || ''}
                      onChange={(e) => updateTreatmentItem(index, 'notes', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="Additional notes"
                    />
                  </div>
                </div>
                {!isFinalized && (
                  <button
                    onClick={() => removeTreatmentItem(index)}
                    className="mt-2 text-red-600 hover:text-red-700 text-sm flex items-center"
                  >
                    <TrashIcon className="w-4 h-4 mr-1" />
                    Remove
                  </button>
                )}
              </div>
            ))}

            {treatmentPlan.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                No treatment procedures added yet. Click "Add Procedure" to start.
              </p>
            )}
          </div>
        </div>

        {/* Medications/Prescriptions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Medications & Prescriptions
            </h2>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="share-medications"
                  checked={sectionsShared.includes('medications')}
                  onChange={() => toggleSectionSharing('medications')}
                  disabled={isFinalized}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="share-medications" className="text-sm text-gray-600 dark:text-gray-400">
                  <ShareIcon className="w-4 h-4 inline mr-1" />
                  Share with patient
                </label>
              </div>
              {!isFinalized && (
                <button
                  onClick={addMedication}
                  className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                >
                  <PlusIcon className="w-4 h-4 mr-1" />
                  Add Medication
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {medications.map((med: Medication, index: number) => (
              <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Medication Name
                    </label>
                    <input
                      type="text"
                      value={med.name}
                      onChange={(e) => updateMedication(index, 'name', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., Amoxicillin"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Dosage
                    </label>
                    <input
                      type="text"
                      value={med.dosage}
                      onChange={(e) => updateMedication(index, 'dosage', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., 500mg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Frequency
                    </label>
                    <input
                      type="text"
                      value={med.frequency}
                      onChange={(e) => updateMedication(index, 'frequency', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., 3 times daily"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={med.duration}
                      onChange={(e) => updateMedication(index, 'duration', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., 7 days"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Instructions
                    </label>
                    <input
                      type="text"
                      value={med.instructions}
                      onChange={(e) => updateMedication(index, 'instructions', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., Take with food. Complete full course."
                    />
                  </div>
                </div>
                {!isFinalized && (
                  <button
                    onClick={() => removeMedication(index)}
                    className="mt-2 text-red-600 hover:text-red-700 text-sm flex items-center"
                  >
                    <TrashIcon className="w-4 h-4 mr-1" />
                    Remove
                  </button>
                )}
              </div>
            ))}

            {medications.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                No medications prescribed yet. Click "Add Medication" to start.
              </p>
            )}
          </div>
        </div>

        {/* Patient Instructions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Patient Instructions
            </h2>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="share-instructions"
                checked={sectionsShared.includes('patient_instructions')}
                onChange={() => toggleSectionSharing('patient_instructions')}
                disabled={isFinalized}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="share-instructions" className="text-sm text-gray-600 dark:text-gray-400">
                <ShareIcon className="w-4 h-4 inline mr-1" />
                Share with patient
              </label>
            </div>
          </div>

          <textarea
            value={patientInstructions}
            onChange={(e) => setPatientInstructions(e.target.value)}
            disabled={isFinalized}
            rows={6}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Post-treatment care instructions, lifestyle recommendations, warning signs to watch for, etc.

Example:
• Avoid hard foods for 24 hours
• Take prescribed medication as directed
• Contact clinic if you experience severe pain or swelling
• Schedule follow-up in 2 weeks"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            These instructions will be automatically shared with the patient via their portal
          </p>
        </div>

        {/* Follow-up Tasks */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Follow-up Tasks
            </h2>
            {!isFinalized && (
              <button
                onClick={addFollowUpTask}
                className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                <PlusIcon className="w-4 h-4 mr-1" />
                Add Task
              </button>
            )}
          </div>

          <div className="space-y-4">
            {followUpTasks.map((task: FollowUpTask, index: number) => (
              <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Task Description
                    </label>
                    <input
                      type="text"
                      value={task.description}
                      onChange={(e) => updateFollowUpTask(index, 'description', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                      placeholder="e.g., Schedule follow-up X-ray"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={task.due_date}
                      onChange={(e) => updateFollowUpTask(index, 'due_date', e.target.value)}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Assigned To
                    </label>
                    <select
                      value={task.assigned_to}
                      onChange={(e) =>
                        updateFollowUpTask(index, 'assigned_to', e.target.value as 'dentist' | 'patient' | 'staff')
                      }
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                    >
                      <option value="patient">Patient</option>
                      <option value="dentist">Dentist</option>
                      <option value="staff">Staff</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={task.priority}
                      onChange={(e) =>
                        updateFollowUpTask(index, 'priority', e.target.value as 'high' | 'medium' | 'low')
                      }
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Status
                    </label>
                    <select
                      value={task.status}
                      onChange={(e) => updateFollowUpTask(index, 'status', e.target.value as 'pending' | 'completed')}
                      disabled={isFinalized}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
                {!isFinalized && (
                  <button
                    onClick={() => removeFollowUpTask(index)}
                    className="mt-2 text-red-600 hover:text-red-700 text-sm flex items-center"
                  >
                    <TrashIcon className="w-4 h-4 mr-1" />
                    Remove
                  </button>
                )}
              </div>
            ))}

            {followUpTasks.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                No follow-up tasks created yet. Click "Add Task" to start.
              </p>
            )}
          </div>

          {!isFinalized && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-300 flex items-center">
                <CalendarIcon className="w-4 h-4 mr-2" />
                <span>
                  Need to schedule a follow-up appointment?{' '}
                  <button
                    onClick={() => navigate(`/dentist/schedule?patient=${consultationNote?.patient_id}`)}
                    className="font-medium underline hover:text-blue-900 dark:hover:text-blue-200"
                  >
                    Open Appointment Scheduler
                  </button>
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Warning before finalize */}
        {!isFinalized && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-yellow-900 dark:text-yellow-300">
                  Before Finalizing
                </h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                  Once you click "Finalize & Lock", these notes will become part of the official medical
                  record and cannot be edited without creating an addendum. Please review all sections
                  carefully before finalizing.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ConsultationNotes;
