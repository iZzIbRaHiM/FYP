import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
  PencilIcon,
  XMarkIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { TextArea } from '../../components/common/TextArea';

const AppointmentDetails: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    appointment_date: '',
    appointment_time: '',
    reason: '',
  });

  useEffect(() => {
    if (id) {
      fetchAppointmentDetails();
    }
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/appointments/appointments/${id}/`);
      setAppointment(response);
      setEditForm({
        appointment_date: response.appointment_date,
        appointment_time: response.appointment_time,
        reason: response.reason || '',
      });
    } catch (error) {
      console.error('Error fetching appointment:', error);
      toast.error('Failed to load appointment details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await api.post(`/appointments/appointments/${id}/cancel/`);
      toast.success('Appointment cancelled successfully');
      navigate('/patient/appointments');
    } catch (error) {
      toast.error('Failed to cancel appointment');
    }
  };

  const handleUpdateAppointment = async () => {
    try {
      await api.patch(`/appointments/appointments/${id}/`, editForm);
      toast.success('Appointment updated successfully');
      setShowEditModal(false);
      fetchAppointmentDetails();
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Failed to update appointment';
      toast.error(errorMessage);
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!appointment) {
    return (
      <DashboardLayout role="patient">
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">Appointment not found</p>
          <Button onClick={() => navigate('/patient/appointments')} className="mt-4">
            Back to Appointments
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const appointmentDateTime = new Date(
    `${appointment.appointment_date}T${appointment.appointment_time}`
  );
  const canModify = appointmentDateTime > new Date() && 
    ['scheduled', 'confirmed'].includes(appointment.status);

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Appointment Details
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              View and manage your appointment
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/patient/appointments')}>
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Appointments
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Details */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Appointment Information
                </h2>
                <Badge variant={
                  appointment.status === 'scheduled' ? 'info' :
                  appointment.status === 'confirmed' ? 'success' :
                  appointment.status === 'cancelled' ? 'error' :
                  'neutral'
                }>
                  {appointment.status?.toUpperCase()}
                </Badge>
              </div>

              <div className="space-y-6">
                {/* Date & Time */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center text-gray-500 dark:text-gray-400 mb-2">
                      <CalendarIcon className="h-5 w-5 mr-2" />
                      <span className="text-sm font-medium">Date</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {format(appointmentDateTime, 'EEEE, MMMM dd, yyyy')}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center text-gray-500 dark:text-gray-400 mb-2">
                      <ClockIcon className="h-5 w-5 mr-2" />
                      <span className="text-sm font-medium">Time</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {format(appointmentDateTime, 'h:mm a')}
                    </p>
                  </div>
                </div>

                {/* Dentist */}
                {appointment.dentist && (
                  <div>
                    <div className="flex items-center text-gray-500 dark:text-gray-400 mb-2">
                      <UserIcon className="h-5 w-5 mr-2" />
                      <span className="text-sm font-medium">Dentist</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                        <UserIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          Dr. {appointment.dentist.first_name} {appointment.dentist.last_name}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {appointment.dentist.email}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Type */}
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Appointment Type
                  </p>
                  <p className="text-gray-900 dark:text-white">
                    {appointment.appointment_type_display || appointment.appointment_type}
                  </p>
                </div>

                {/* Reason */}
                {appointment.reason && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                      Reason for Visit
                    </p>
                    <p className="text-gray-900 dark:text-white">{appointment.reason}</p>
                  </div>
                )}

                {/* Notes */}
                {appointment.notes && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                      Dentist Notes
                    </p>
                    <p className="text-gray-900 dark:text-white">{appointment.notes}</p>
                  </div>
                )}

                {/* Duration */}
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                    Duration
                  </p>
                  <p className="text-gray-900 dark:text-white">
                    {appointment.duration_minutes || 30} minutes
                  </p>
                </div>
              </div>
            </Card>

            {/* Timeline */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Timeline
              </h2>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <CheckIcon className="h-6 w-6 text-green-500" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Appointment Created
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {format(new Date(appointment.created_at), 'MMM dd, yyyy h:mm a')}
                    </p>
                  </div>
                </div>
                {appointment.updated_at !== appointment.created_at && (
                  <div className="flex items-start">
                    <div className="flex-shrink-0">
                      <CheckIcon className="h-6 w-6 text-blue-500" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Last Updated
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {format(new Date(appointment.updated_at), 'MMM dd, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Actions Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Actions
              </h2>
              <div className="space-y-3">
                {canModify && (
                  <>
                    <Button
                      fullWidth
                      variant="outline"
                      onClick={() => setShowEditModal(true)}
                    >
                      <PencilIcon className="h-5 w-5 mr-2" />
                      Modify Appointment
                    </Button>
                    <Button
                      fullWidth
                      variant="outline"
                      onClick={handleCancelAppointment}
                      className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <XMarkIcon className="h-5 w-5 mr-2" />
                      Cancel Appointment
                    </Button>
                  </>
                )}
                <Button fullWidth variant="outline">
                  <CalendarIcon className="h-5 w-5 mr-2" />
                  Add to Calendar
                </Button>
              </div>
            </Card>

            {/* Reminder */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 dark:text-blue-300 mb-2">
                Reminder
              </h3>
              <p className="text-sm text-blue-800 dark:text-blue-400">
                You will receive a reminder notification 24 hours before your appointment.
              </p>
            </div>

            {/* Contact Info */}
            {appointment.dentist && (
              <Card>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Need Help?
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Contact the clinic if you have any questions
                </p>
                <Button fullWidth variant="outline">
                  Contact Clinic
                </Button>
              </Card>
            )}
          </div>
        </div>

        {/* Edit Modal */}
        <Modal
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          title="Modify Appointment"
        >
          <div className="space-y-4">
            <Input
              label="Date"
              type="date"
              value={editForm.appointment_date}
              onChange={(e) => setEditForm({ ...editForm, appointment_date: e.target.value })}
              min={format(new Date(), 'yyyy-MM-dd')}
            />
            <Input
              label="Time"
              type="time"
              value={editForm.appointment_time}
              onChange={(e) => setEditForm({ ...editForm, appointment_time: e.target.value })}
            />
            <TextArea
              label="Reason"
              rows={3}
              value={editForm.reason}
              onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
            />
            <div className="flex space-x-3 pt-4">
              <Button variant="outline" fullWidth onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button fullWidth onClick={handleUpdateAppointment}>
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default AppointmentDetails;
