/**
 * Patient Records Viewer
 * Comprehensive view of patient's medical history for dentists
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../utils/errorHandler';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  profile?: {
    medical_history: any;
    allergies: string;
    emergency_contact: string;
  };
}

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  status: string;
  reason: string;
}

interface Diagnosis {
  id: string;
  primary_diagnosis: string;
  confidence_score: number;
  severity: string;
  created_at: string;
}

interface ConsultationNote {
  id: string;
  chief_complaint: string;
  diagnosis: string;
  treatment_plan: string;
  follow_up_required: boolean;
  created_at: string;
}

const PatientRecordsViewer: React.FC = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  
  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [consultationNotes, setConsultationNotes] = useState<ConsultationNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'appointments' | 'diagnoses' | 'notes'>('overview');

  useEffect(() => {
    if (patientId) {
      fetchPatientData();
    }
  }, [patientId]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      
      const [patientRes, appointmentsRes, diagnosesRes, notesRes] = await Promise.all([
        api.get(`/accounts/users/${patientId}/`),
        api.get(`/appointments/appointments/?patient=${patientId}`),
        api.get(`/diagnoses/diagnoses/?patient=${patientId}`),
        api.get(`/appointments/consultation-notes/?patient=${patientId}`),
      ]);

      setPatient(patientRes.data);
      setAppointments(appointmentsRes.data.results || appointmentsRes.data);
      setDiagnoses(diagnosesRes.data.results || diagnosesRes.data);
      setConsultationNotes(notesRes.data.results || notesRes.data);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to load patient records'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error || 'Patient not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 text-red-600 hover:text-red-800 font-medium"
          >
            ← Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:text-white mb-4 flex items-center"
        >
          ← Back
        </button>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          {patient.first_name} {patient.last_name}
        </h1>
        <p className="text-gray-600 dark:text-gray-300 mt-1">Patient Medical Records</p>
      </div>

      {/* Patient Info Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6 p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Patient Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Email</p>
            <p className="font-medium text-gray-900 dark:text-white">{patient.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Phone</p>
            <p className="font-medium text-gray-900 dark:text-white">{patient.phone || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-300">Date of Birth</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {patient.date_of_birth ? new Date(patient.date_of_birth).toLocaleDateString() : 'N/A'}
            </p>
          </div>
          {patient.profile?.allergies && (
            <div className="col-span-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">Allergies</p>
              <p className="font-medium text-red-600">{patient.profile.allergies}</p>
            </div>
          )}
          {patient.profile?.emergency_contact && (
            <div className="col-span-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">Emergency Contact</p>
              <p className="font-medium text-gray-900 dark:text-white">{patient.profile.emergency_contact}</p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="-mb-px flex space-x-8">
          <TabButton
            label="Overview"
            active={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          />
          <TabButton
            label={`Appointments (${appointments.length})`}
            active={activeTab === 'appointments'}
            onClick={() => setActiveTab('appointments')}
          />
          <TabButton
            label={`Diagnoses (${diagnoses.length})`}
            active={activeTab === 'diagnoses'}
            onClick={() => setActiveTab('diagnoses')}
          />
          <TabButton
            label={`Notes (${consultationNotes.length})`}
            active={activeTab === 'notes'}
            onClick={() => setActiveTab('notes')}
          />
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Appointments" value={appointments.length} color="blue" />
          <StatCard title="Total Diagnoses" value={diagnoses.length} color="purple" />
          <StatCard title="Consultation Notes" value={consultationNotes.length} color="green" />
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-4">
          {appointments.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-300 text-center py-8">No appointments found</p>
          ) : (
            appointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          )}
        </div>
      )}

      {activeTab === 'diagnoses' && (
        <div className="space-y-4">
          {diagnoses.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-300 text-center py-8">No diagnoses found</p>
          ) : (
            diagnoses.map((diagnosis) => (
              <DiagnosisCard key={diagnosis.id} diagnosis={diagnosis} />
            ))
          )}
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="space-y-4">
          {consultationNotes.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-300 text-center py-8">No consultation notes found</p>
          ) : (
            consultationNotes.map((note) => (
              <ConsultationNoteCard key={note.id} note={note} />
            ))
          )}
        </div>
      )}
    </div>
  );
};

// Helper Components
const TabButton: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({
  label,
  active,
  onClick,
}) => (
  <button
    onClick={onClick}
    className={`py-4 px-1 border-b-2 font-medium text-sm ${
      active
        ? 'border-blue-500 text-blue-600'
        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
    }`}
  >
    {label}
  </button>
);

const StatCard: React.FC<{ title: string; value: number; color: string }> = ({ title, value, color }) => (
  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{title}</p>
    <p className={`text-4xl font-bold text-${color}-600`}>{value}</p>
  </div>
);

const AppointmentCard: React.FC<{ appointment: Appointment }> = ({ appointment }) => (
  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-lg font-semibold text-gray-900 dark:text-white">
          {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.appointment_time}
        </p>
        <p className="text-gray-600 dark:text-gray-300 mt-1">{appointment.appointment_type}</p>
        {appointment.reason && <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">{appointment.reason}</p>}
      </div>
      <span
        className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(appointment.status)}`}
      >
        {appointment.status}
      </span>
    </div>
  </div>
);

const DiagnosisCard: React.FC<{ diagnosis: Diagnosis }> = ({ diagnosis }) => (
  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-lg font-semibold text-gray-900 dark:text-white">{diagnosis.primary_diagnosis}</p>
        <p className="text-gray-600 dark:text-gray-300 mt-1">
          Confidence: {diagnosis.confidence_score}% | Severity: {diagnosis.severity}
        </p>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
          {new Date(diagnosis.created_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  </div>
);

const ConsultationNoteCard: React.FC<{ note: ConsultationNote }> = ({ note }) => (
  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
    <div className="mb-3">
      <p className="text-lg font-semibold text-gray-900 dark:text-white">{note.chief_complaint}</p>
      <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
        {new Date(note.created_at).toLocaleDateString()}
      </p>
    </div>
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Diagnosis:</p>
        <p className="text-gray-900 dark:text-white">{note.diagnosis}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Treatment Plan:</p>
        <p className="text-gray-900 dark:text-white">{note.treatment_plan}</p>
      </div>
      {note.follow_up_required && (
        <p className="text-yellow-600 font-medium text-sm">⚠️ Follow-up Required</p>
      )}
    </div>
  </div>
);

const getStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    scheduled: 'bg-blue-100 text-blue-800',
    confirmed: 'bg-green-100 text-green-800',
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
    no_show: 'bg-yellow-100 text-yellow-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

export default PatientRecordsViewer;

