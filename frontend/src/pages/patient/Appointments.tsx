import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { CalendarIcon, ClockIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { TextArea } from '../../components/common/TextArea';
import toast from 'react-hot-toast';

const Appointments: React.FC = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [dentists, setDentists] = useState<any[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    dentist: '',
    date: '',
    time: '',
    reason: '',
    appointment_type: 'consultation',
  });

  useEffect(() => {
    fetchAppointments();
    fetchDentists();
  }, []);

  // Debug: Log dentists state changes
  useEffect(() => {
    console.log('🔄 Dentists state updated:', dentists);
    console.log('📊 Dentists count:', dentists.length);
  }, [dentists]);

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments/appointments/');
      setAppointments(response.results || response || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const fetchDentists = async () => {
    try {
      console.log('🔍 Fetching dentists...');
      const response = await api.get('/accounts/users/?role=dentist');
      console.log('✅ Dentist API response:', response);
      
      const dentistList = response.results || response.data || response || [];
      console.log('👨‍⚕️ Dentist list:', dentistList);
      console.log('📊 Total dentists found:', dentistList.length);
      
      setDentists(dentistList);
      
      if (dentistList.length === 0) {
        console.warn('⚠️ No dentists found in the response!');
        toast.error('No dentists available. Please contact support.');
      } else {
        console.log('✅ Dentists loaded successfully');
      }
    } catch (error: any) {
      console.error('❌ Error fetching dentists:', error);
      console.error('Response data:', error.response?.data);
      console.error('Status:', error.response?.status);
      
      // Handle specific error cases
      if (error.response?.status === 401) {
        toast.error('Session expired. Please logout and login again.');
      } else if (error.response?.status === 403) {
        toast.error('Permission denied. Please check your account permissions.');
      } else if (error.response?.status === 404) {
        toast.error('Dentist service not available. Please contact support.');
      } else {
        toast.error('Failed to load dentists. Please refresh the page.');
      }
    }
  };

  const handleBookAppointment = async () => {
    try {
      if (!bookingForm.dentist || !bookingForm.date || !bookingForm.time) {
        toast.error('Please fill in all required fields');
        return;
      }

      const appointmentData = {
        dentist: bookingForm.dentist,
        appointment_date: bookingForm.date,
        appointment_time: bookingForm.time,
        appointment_type: bookingForm.appointment_type,
        reason: bookingForm.reason,
        duration_minutes: 30,
      };
      
      console.log('Sending appointment data:', appointmentData);

      await api.createAppointment(appointmentData);
      toast.success('Appointment booked successfully!');
      setShowBookingModal(false);
      setBookingForm({ dentist: '', date: '', time: '', reason: '', appointment_type: 'consultation' });
      fetchAppointments();
    } catch (error: any) {
      console.error('Booking error:', error.response?.data);
      const errorMessage = error.response?.data?.appointment_time?.[0] || 
                          error.response?.data?.detail || 
                          error.response?.data?.error ||
                          JSON.stringify(error.response?.data) ||
                          'Failed to book appointment';
      toast.error(errorMessage);
    }
  };

  const handleCancelAppointment = async (id: number) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await api.post(`/appointments/appointments/${id}/cancel/`);
        toast.success('Appointment cancelled');
        fetchAppointments();
      } catch (error) {
        toast.error('Failed to cancel appointment');
      }
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, any> = {
      scheduled: 'info',
      completed: 'success',
      cancelled: 'error',
      rescheduled: 'warning',
    };
    return <Badge variant={statusMap[status] || 'neutral'}>{status}</Badge>;
  };

  const upcomingAppointments = appointments.filter(
    (a) => {
      const appointmentDate = new Date(`${a.appointment_date}T${a.appointment_time}`);
      return appointmentDate >= new Date() && (a.status === 'scheduled' || a.status === 'confirmed');
    }
  );
  const pastAppointments = appointments.filter(
    (a) => {
      const appointmentDate = new Date(`${a.appointment_date}T${a.appointment_time}`);
      return appointmentDate < new Date() || (a.status !== 'scheduled' && a.status !== 'confirmed');
    }
  );

  const reasonOptions = [
    { value: 'consultation', label: 'General Consultation' },
    { value: 'checkup', label: 'Regular Checkup' },
    { value: 'cleaning', label: 'Teeth Cleaning' },
    { value: 'treatment', label: 'Treatment' },
    { value: 'followup', label: 'Follow-up Visit' },
    { value: 'emergency', label: 'Emergency' },
  ];

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white">Appointments</h1>
            <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">Manage your dental appointments</p>
          </div>
          <Button onClick={() => setShowBookingModal(true)}>
            <PlusIcon className="h-5 w-5 mr-2" />
            Book Appointment
          </Button>
        </div>

        {/* Upcoming Appointments */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Upcoming Appointments</h2>
          {upcomingAppointments.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">              {upcomingAppointments.map((appointment) => {
                const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
                return (
                  <Card key={appointment.id}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                          <CalendarIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {format(appointmentDateTime, 'EEEE, MMMM dd, yyyy')}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center mt-1">
                            <ClockIcon className="h-4 w-4 mr-1" />
                            {format(appointmentDateTime, 'h:mm a')}
                          </p>
                          {appointment.dentist_name && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                              Dr. {appointment.dentist_name}
                            </p>
                          )}
                        </div>
                      </div>
                      {getStatusBadge(appointment.status)}
                    </div>
                    {appointment.reason && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{appointment.reason}</p>
                    )}
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        fullWidth
                        onClick={() => handleCancelAppointment(appointment.id)}
                      >
                        <XMarkIcon className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon={<CalendarIcon className="h-12 w-12 text-gray-300" />}
                title="No Upcoming Appointments"
                description="Book an appointment to consult with a dentist"
                action={{
                  label: 'Book Now',
                  onClick: () => setShowBookingModal(true),
                }}
              />
            </Card>
          )}
        </div>

        {/* Past Appointments */}
        {pastAppointments.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Past Appointments</h2>
            <Card>
              <div className="space-y-3">
                {pastAppointments.map((appointment) => {
                  const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
                  return (
                    <div
                      key={appointment.id}
                      className="flex justify-between items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">
                            {format(appointmentDateTime, 'dd')}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-300">
                            {format(appointmentDateTime, 'MMM')}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {format(appointmentDateTime, 'EEEE, h:mm a')}
                          </p>
                          {appointment.dentist_name && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                              Dr. {appointment.dentist_name}
                            </p>
                          )}
                          {appointment.reason && (
                            <p className="text-sm text-gray-600 dark:text-gray-300">{appointment.reason}</p>
                          )}
                        </div>
                      </div>
                      {getStatusBadge(appointment.status)}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* Booking Modal */}
        <Modal
          open={showBookingModal}
          onClose={() => {
            console.log('🔒 Closing modal');
            setShowBookingModal(false);
          }}
          title="Book New Appointment"
        >
          <div className="space-y-4">
            {/* Debug info */}
            {dentists.length === 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-4">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  ⚠️ No dentists loaded. Please refresh the page or contact support.
                </p>
              </div>
            )}
            
            <Select
              label="Select Dentist"
              options={[
                { value: '', label: 'Choose a dentist...' },
                ...dentists.map(d => ({
                  value: d.id,
                  label: `Dr. ${d.first_name} ${d.last_name}${d.profile?.specialization ? ` - ${d.profile.specialization}` : ''}`
                }))
              ]}
              value={bookingForm.dentist}
              onChange={(e) => setBookingForm({ ...bookingForm, dentist: e.target.value })}
              required
            />
            <Select
              label="Appointment Type"
              options={reasonOptions}
              value={bookingForm.appointment_type}
              onChange={(e) => setBookingForm({ ...bookingForm, appointment_type: e.target.value })}
            />
            <Input
              label="Preferred Date"
              type="date"
              value={bookingForm.date}
              onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
              min={format(new Date(), 'yyyy-MM-dd')}
              required
            />
            <Input
              label="Preferred Time"
              type="time"
              value={bookingForm.time}
              onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
              required
            />
            <TextArea
              label="Additional Notes (Optional)"
              rows={3}
              value={bookingForm.reason}
              onChange={(e) => setBookingForm({ ...bookingForm, reason: e.target.value })}
              placeholder="Any specific concerns or requests..."
            />
            <div className="flex space-x-3 pt-4">
              <Button variant="outline" fullWidth onClick={() => setShowBookingModal(false)}>
                Cancel
              </Button>
              <Button fullWidth onClick={handleBookAppointment}>
                Book Appointment
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Appointments;

