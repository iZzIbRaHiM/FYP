/**
 * Schedule/Appointments Page (Dentist) - BITE AI Platform
 * Manage appointments, view calendar, schedule patients
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  VideoCameraIcon,
  MapPinIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { format, addDays } from 'date-fns';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import Input from '../../components/common/Input';
import api from '../../services/api';

interface Appointment {
  id: number;
  patient: {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
  };
  dentist: {
    id: number;
    first_name: string;
    last_name: string;
  };
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  reason: string;
  status: string;
  appointment_type: string;
  notes?: string;
  created_at: string;
}

const Schedule: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [newAppointment, setNewAppointment] = useState({
    patient_id: '',
    appointment_date: format(new Date(), 'yyyy-MM-dd'),
    appointment_time: '09:00',
    duration: 30,
    appointment_type: 'checkup',
    reason: '',
    notes: '',
  });
  const [stats, setStats] = useState({
    totalToday: 0,
    totalHours: 0,
    patientsToday: 0,
    virtualVisits: 0,
  });

  useEffect(() => {
    fetchAppointments();
    fetchPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const fetchPatients = async () => {
    try {
      const response = await api.get('/accounts/users/', {
        params: { role: 'patient' }
      });
      setPatients(response.results || response.data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      setPatients([]);
    }
  };

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const response = await api.get('/appointments/appointments/', {
        params: {
          start_date: dateStr,
          end_date: dateStr,
        },
      });
      const fetchedAppointments = response.results || response.data || [];
      setAppointments(fetchedAppointments);

      // Calculate stats
      const today = format(new Date(), 'yyyy-MM-dd');
      const todayAppointments = fetchedAppointments.filter(
        (apt: Appointment) => apt.appointment_date === today
      );

      setStats({
        totalToday: todayAppointments.length,
        totalHours: todayAppointments.reduce((sum: number, apt: Appointment) => sum + (apt.duration_minutes || 30), 0) / 60,
        patientsToday: todayAppointments.length,
        virtualVisits: todayAppointments.filter((apt: Appointment) => 
          apt.appointment_type?.toLowerCase() === 'virtual'
        ).length,
      });
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAppointment = async () => {
    if (!newAppointment.patient_id) {
      alert('Please select a patient');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/appointments/appointments/', {
        patient: parseInt(newAppointment.patient_id),
        appointment_date: newAppointment.appointment_date,
        appointment_time: newAppointment.appointment_time,
        duration_minutes: newAppointment.duration,
        appointment_type: newAppointment.appointment_type,
        reason: newAppointment.reason,
        notes: newAppointment.notes,
        status: 'scheduled',
      });

      // Reset form and close modal
      setNewAppointment({
        patient_id: '',
        appointment_date: format(new Date(), 'yyyy-MM-dd'),
        appointment_time: '09:00',
        duration: 30,
        appointment_type: 'checkup',
        reason: '',
        notes: '',
      });
      setShowAddModal(false);
      
      // Refresh appointments
      fetchAppointments();
      alert('Appointment created successfully!');
    } catch (error: any) {
      console.error('Error creating appointment:', error);
      alert(error.response?.data?.message || 'Failed to create appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await api.patch(`/appointments/appointments/${appointmentId}/`, {
        status: 'cancelled'
      });
      fetchAppointments();
      alert('Appointment cancelled successfully!');
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      alert('Failed to cancel appointment. Please try again.');
    }
  };

  const handleCompleteAppointment = async (appointmentId: number) => {
    try {
      await api.patch(`/appointments/appointments/${appointmentId}/`, {
        status: 'completed'
      });
      fetchAppointments();
      alert('Appointment marked as completed!');
    } catch (error) {
      console.error('Error completing appointment:', error);
      alert('Failed to complete appointment. Please try again.');
    }
  };

  const todayAppointments = appointments.filter(
    (apt) => apt.appointment_date === format(selectedDate, 'yyyy-MM-dd')
  );

  const filteredAppointments = todayAppointments.filter((apt) => {
    const patientName = `${apt.patient.first_name} ${apt.patient.last_name}`.toLowerCase();
    const searchLower = searchQuery.toLowerCase();
    return (
      patientName.includes(searchLower) ||
      apt.patient.email.toLowerCase().includes(searchLower) ||
      apt.reason?.toLowerCase().includes(searchLower)
    );
  });

  const getStatusBadge = (status: string): 'success' | 'warning' | 'error' | 'info' | 'neutral' => {
    switch (status.toLowerCase()) {
      case 'scheduled':
      case 'confirmed':
        return 'info';
      case 'completed':
        return 'success';
      case 'cancelled':
        return 'neutral';
      case 'no-show':
        return 'error';
      default:
        return 'neutral';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'checkup':
        return 'bg-primary-100 text-primary-700';
      case 'cleaning':
        return 'bg-success-100 text-success-700';
      case 'consultation':
        return 'bg-secondary-100 text-secondary-700';
      case 'treatment':
        return 'bg-warning-100 text-warning-700';
      case 'emergency':
        return 'bg-alert-100 text-alert-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Schedule</h1>
            <p className="text-gray-600 dark:text-gray-300">Manage your appointments and calendar</p>
          </div>
          <Button
            variant="primary"
            leftIcon={<PlusIcon className="h-5 w-5" />}
            onClick={() => setShowAddModal(true)}
          >
            New Appointment
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-100 rounded-lg">
                <CalendarIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Today's Appointments</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalToday}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-success-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalHours.toFixed(1)}h</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-warning-100 rounded-lg">
                <UserIcon className="h-6 w-6 text-warning-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Patients Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.patientsToday}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-secondary-100 rounded-lg">
                <VideoCameraIcon className="h-6 w-6 text-secondary-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Virtual Visits</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.virtualVisits}</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar/Date Selector */}
          <Card className="lg:col-span-1">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {format(selectedDate, 'MMMM yyyy')}
                </h2>
                <div className="flex gap-2">
                  <button 
                    className="p-1 hover:bg-gray-100 rounded"
                    onClick={() => setSelectedDate(addDays(selectedDate, -30))}
                  >
                    <ChevronLeftIcon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                  </button>
                  <button 
                    className="p-1 hover:bg-gray-100 rounded"
                    onClick={() => setSelectedDate(addDays(selectedDate, 30))}
                  >
                    <ChevronRightIcon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                  </button>
                </div>
              </div>

              {/* Simple Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 text-center">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                  <div key={idx} className="text-xs font-medium text-gray-500 dark:text-gray-400 py-2">
                    {day}
                  </div>
                ))}
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <button
                    key={day}
                    onClick={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setDate(day);
                      setSelectedDate(newDate);
                    }}
                    className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                      day === selectedDate.getDate()
                        ? 'bg-primary-600 text-white'
                        : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t">
              <Button 
                variant="outline" 
                fullWidth
                onClick={() => setSelectedDate(new Date())}
              >
                Today
              </Button>
            </div>
          </Card>

          {/* Appointments List */}
          <Card className="lg:col-span-2">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Appointments for {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </h2>
                <div className="flex gap-2">
                  {['day', 'week', 'month'].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode as any)}
                      className={`px-3 py-1 rounded text-sm font-medium ${
                        viewMode === mode
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                placeholder="Search appointments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />}
              />
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                <p className="mt-4 text-gray-600 dark:text-gray-300">Loading appointments...</p>
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="text-center py-12">
                <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-300">
                  {searchQuery ? 'No appointments match your search' : 'No appointments scheduled for this day'}
                </p>
                <Button variant="outline" className="mt-4" onClick={() => setShowAddModal(true)}>
                  Schedule Appointment
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAppointments.map((apt) => (
                  <motion.div
                    key={apt.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-l-4 border-primary-500 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <ClockIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {apt.appointment_time} - {apt.duration_minutes || 30} min
                          </span>
                          <Badge variant={getStatusBadge(apt.status)}>{apt.status}</Badge>
                          {apt.appointment_type?.toLowerCase() === 'virtual' && (
                            <div className="flex items-center gap-1 text-secondary-600 text-xs">
                              <VideoCameraIcon className="h-3 w-3" />
                              <span>Virtual</span>
                            </div>
                          )}
                          {apt.appointment_type?.toLowerCase() !== 'virtual' && (
                            <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300 text-xs">
                              <MapPinIcon className="h-3 w-3" />
                              <span>In-person</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mb-1">
                          <UserIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                          <span className="text-gray-900 dark:text-white font-medium">
                            {apt.patient.first_name} {apt.patient.last_name}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 text-sm">({apt.patient.email})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(
                              apt.appointment_type
                            )}`}
                          >
                            {apt.appointment_type || 'General'}
                          </span>
                          {apt.reason && (
                            <span className="text-sm text-gray-600 dark:text-gray-300">• {apt.reason}</span>
                          )}
                        </div>

                        {apt.notes && (
                          <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                            <strong>Notes:</strong> {apt.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 ml-4">
                        {apt.status.toLowerCase() === 'scheduled' && (
                          <>
                            <Button 
                              variant="primary" 
                              size="sm"
                              onClick={() => handleCompleteAppointment(apt.id)}
                            >
                              Complete
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleCancelAppointment(apt.id)}
                              className="border-red-300 text-red-700 hover:bg-red-50"
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                        {apt.status.toLowerCase() !== 'scheduled' && (
                          <Button variant="outline" size="sm" disabled>
                            {apt.status}
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* New Appointment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Schedule New Appointment</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-gray-300"
                disabled={submitting}
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Patient Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Patient *
                </label>
                <select
                  value={newAppointment.patient_id}
                  onChange={(e) => setNewAppointment({ ...newAppointment, patient_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                  required
                  disabled={submitting}
                >
                  <option value="">Select a patient</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.first_name} {patient.last_name} - {patient.email}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={newAppointment.appointment_date}
                    onChange={(e) => setNewAppointment({ ...newAppointment, appointment_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Time *
                  </label>
                  <input
                    type="time"
                    value={newAppointment.appointment_time}
                    onChange={(e) => setNewAppointment({ ...newAppointment, appointment_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              {/* Duration and Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Duration (minutes) *
                  </label>
                  <select
                    value={newAppointment.duration}
                    onChange={(e) => setNewAppointment({ ...newAppointment, duration: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                    disabled={submitting}
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="90">1.5 hours</option>
                    <option value="120">2 hours</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Appointment Type *
                  </label>
                  <select
                    value={newAppointment.appointment_type}
                    onChange={(e) => setNewAppointment({ ...newAppointment, appointment_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                    disabled={submitting}
                  >
                    <option value="checkup">Checkup</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="consultation">Consultation</option>
                    <option value="treatment">Treatment</option>
                    <option value="follow-up">Follow-up</option>
                    <option value="emergency">Emergency</option>
                    <option value="virtual">Virtual Visit</option>
                  </select>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Reason for Visit
                </label>
                <input
                  type="text"
                  value={newAppointment.reason}
                  onChange={(e) => setNewAppointment({ ...newAppointment, reason: e.target.value })}
                  placeholder="e.g., Routine checkup, Tooth pain, Follow-up"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                  disabled={submitting}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes
                </label>
                <textarea
                  value={newAppointment.notes}
                  onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                  rows={3}
                  placeholder="Any additional information..."
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary-500"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button 
                variant="outline" 
                onClick={() => setShowAddModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button 
                variant="primary" 
                onClick={handleCreateAppointment}
                disabled={submitting}
              >
                {submitting ? 'Creating...' : 'Create Appointment'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Schedule;

