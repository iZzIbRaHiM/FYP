import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/features/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  CheckCircleIcon,
  ClockIcon,
  UserGroupIcon,
  CalendarIcon,
  ExclamationCircleIcon,
  PlusIcon,
  MapIcon,
  ChartBarIcon,
  ArrowsPointingOutIcon,
  SparklesIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';

const DentistDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    pendingReviews: 0,
    validatedToday: 0,
    totalPatients: 0,
    upcomingAppointments: 0,
  });
  const [pendingDiagnoses, setPendingDiagnoses] = useState<any[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const today = format(new Date(), 'yyyy-MM-dd');

      // Fetch pending diagnoses
      const diagnosesResponse = await api.get('/diagnoses/', {
        params: { status: 'PENDING_REVIEW' },
      });
      const pending = Array.isArray(diagnosesResponse) ? diagnosesResponse : (diagnosesResponse?.results ?? diagnosesResponse?.data ?? []);
      setPendingDiagnoses(Array.isArray(pending) ? pending.slice(0, 5) : []);

      // Fetch today's appointments with proper endpoint
      const appointmentsResponse = await api.get('/appointments/appointments/', {
        params: { 
          start_date: today,
          end_date: today,
          status: 'scheduled'
        },
      });
      const appointments = Array.isArray(appointmentsResponse) ? appointmentsResponse : (appointmentsResponse?.results ?? appointmentsResponse?.data ?? []);
      setTodayAppointments(appointments.slice(0, 5));

      // Fetch total patients count
      const patientsResponse = await api.get('/accounts/users/', {
        params: { role: 'patient' }
      });
      const patients = Array.isArray(patientsResponse) ? patientsResponse : (patientsResponse?.results ?? patientsResponse?.data ?? []);

      // Calculate stats
      const allDiagnosesResponse = await api.get('/diagnoses/');
      const allDiagnoses = Array.isArray(allDiagnosesResponse) ? allDiagnosesResponse : (allDiagnosesResponse?.results ?? allDiagnosesResponse?.data ?? []);
      const validatedToday = allDiagnoses.filter((d: any) => {
        if (!d.reviewed_at && !d.updated_at) return false;
        const reviewDate = format(new Date(d.reviewed_at || d.updated_at), 'yyyy-MM-dd');
        return (d.status === 'CONFIRMED' || d.status === 'confirmed') && reviewDate === today;
      });

      setStats({
        pendingReviews: pending.length,
        validatedToday: validatedToday.length,
        totalPatients: patients.length,
        upcomingAppointments: appointments.length,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Set empty states on error
      setPendingDiagnoses([]);
      setTodayAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="dentist">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white">Dentist Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">Welcome back! Here's your overview for today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Pending Reviews"
            value={stats.pendingReviews}
            icon={ClockIcon}
            trend={stats.pendingReviews > 0 ? 'up' : 'neutral'}
            loading={loading}
          />
          <StatCard
            title="Validated Today"
            value={stats.validatedToday}
            icon={CheckCircleIcon}
            loading={loading}
          />
          <StatCard
            title="Total Patients"
            value={stats.totalPatients}
            icon={UserGroupIcon}
            loading={loading}
          />
          <StatCard
            title="Today's Appointments"
            value={stats.upcomingAppointments}
            icon={CalendarIcon}
            loading={loading}
          />
        </div>

        {/* AI Analysis Tools Section - NEW for Dentist */}
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center space-x-3 mb-4">
            <SparklesIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">AI Analysis Tools</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm">
            Access advanced AI visualization tools for patient diagnoses
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* M12: Heatmap Visualization */}
            <Link
              to={pendingDiagnoses.length > 0 ? `/dentist/heatmap/${pendingDiagnoses[0].id}` : '/dentist/verification'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <MapIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                  {pendingDiagnoses.length > 0 && (
                    <Badge variant="success" className="text-xs">Available</Badge>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Heatmap View</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Interactive AI detection regions with severity levels
                </p>
              </div>
            </Link>

            {/* M14: Confidence Scores */}
            <Link
              to={pendingDiagnoses.length > 0 ? `/dentist/confidence/${pendingDiagnoses[0].id}` : '/dentist/verification'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ChartBarIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  {pendingDiagnoses.length > 0 && (
                    <Badge variant="success" className="text-xs">Available</Badge>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Confidence Scores</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  AI model confidence levels and accuracy metrics
                </p>
              </div>
            </Link>

            {/* M15: Image Comparison */}
            <Link
              to={pendingDiagnoses.length > 0 ? `/dentist/image-comparison/${pendingDiagnoses[0].id}` : '/dentist/verification'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ArrowsPointingOutIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  {pendingDiagnoses.length > 0 && (
                    <Badge variant="success" className="text-xs">Available</Badge>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Compare Images</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Side-by-side or overlay X-ray comparison
                </p>
              </div>
            </Link>

            {/* M16: Condition Timeline */}
            <Link
              to="/dentist/condition-timeline/1"
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ClockIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <Badge variant="info" className="text-xs">View All</Badge>
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Patient Timeline</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Track patient dental health progression
                </p>
              </div>
            </Link>
          </div>

          {pendingDiagnoses.length === 0 && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-300 text-center">
                No pending reviews. AI analysis tools available when reviewing patient cases.
              </p>
            </div>
          )}
        </Card>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Pending Reviews */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Pending AI Reviews</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    Diagnoses waiting for your validation
                  </p>
                </div>
                <Link to="/dentist/verification">
                  <Button size="sm">View All</Button>
                </Link>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-24 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : pendingDiagnoses.length > 0 ? (
                <div className="space-y-4">
                  {pendingDiagnoses.map((diagnosis) => (
                    <div
                      key={diagnosis.id}
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 hover:shadow-sm transition-all"
                    >
                      <Link to={`/dentist/verification/${diagnosis.id}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <Badge variant="warning">Pending Review</Badge>
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                {format(new Date(diagnosis.created_at), 'MMM dd, h:mm a')}
                              </span>
                            </div>
                            <p className="text-sm text-gray-900 dark:text-white line-clamp-2">
                              {diagnosis.diagnosis_result || 'AI analysis complete, awaiting validation'}
                            </p>
                            <div className="flex items-center space-x-2 mt-2">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                Confidence: {diagnosis.confidence_score || 85}%
                              </span>
                            </div>
                          </div>
                          <ExclamationCircleIcon className="h-6 w-6 text-yellow-500 flex-shrink-0 ml-4" />
                        </div>
                      </Link>
                      
                      {/* Quick Analysis Buttons */}
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Quick Analysis:</p>
                        <div className="flex flex-wrap gap-2">
                          <Link to={`/dentist/heatmap/${diagnosis.id}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              <MapIcon className="h-3 w-3 mr-1" />
                              Heatmap
                            </Button>
                          </Link>
                          <Link to={`/dentist/confidence/${diagnosis.id}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              <ChartBarIcon className="h-3 w-3 mr-1" />
                              Confidence
                            </Button>
                          </Link>
                          <Link to={`/dentist/image-comparison/${diagnosis.id}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              <ArrowsPointingOutIcon className="h-3 w-3 mr-1" />
                              Compare
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-3" />
                  <p className="text-gray-600 dark:text-gray-300">All caught up! No pending reviews.</p>
                </div>
              )}
            </Card>
          </div>

          {/* Today's Schedule */}
          <div className="lg:col-span-1">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Today's Schedule</h2>
                <div className="flex gap-2">
                  <Button 
                    variant="primary" 
                    size="sm"
                    leftIcon={<PlusIcon className="h-4 w-4" />}
                    onClick={() => navigate('/dentist/schedule')}
                  >
                    New
                  </Button>
                  <Link to="/dentist/schedule">
                    <Button variant="outline" size="sm">
                      View Calendar
                    </Button>
                  </Link>
                </div>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-20 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : todayAppointments.length > 0 ? (
                <div className="space-y-3">
                  {todayAppointments.map((appointment) => (
                    <Link
                      key={appointment.id}
                      to="/dentist/schedule"
                      className="block p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 rounded-lg hover:shadow-md transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {appointment.appointment_time || 'TBD'}
                        </span>
                        <Badge variant="info">{appointment.status || 'Scheduled'}</Badge>
                      </div>
                      <div className="flex items-center gap-2 mb-1">
                        <UserGroupIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <p className="text-sm text-gray-900 dark:text-white font-medium">
                          {appointment.patient?.first_name} {appointment.patient?.last_name}
                        </p>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {appointment.reason || appointment.appointment_type || 'General checkup'}
                      </p>
                      {appointment.notes && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 italic">{appointment.notes}</p>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm">No appointments today</p>
                </div>
              )}
            </Card>

            {/* Quick Actions */}
            <Card className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link to="/dentist/verification">
                  <Button variant="outline" fullWidth className="justify-start">
                    <ClockIcon className="h-5 w-5 mr-3" />
                    Review Pending Cases
                  </Button>
                </Link>
                <Link to={todayAppointments.length > 0 ? `/dentist/consultation-notes/${todayAppointments[0].id}` : '/dentist/schedule'}>
                  <Button variant="outline" fullWidth className="justify-start">
                    <DocumentTextIcon className="h-5 w-5 mr-3" />
                    {todayAppointments.length > 0 ? 'Add Consultation Notes' : 'View Schedule'}
                  </Button>
                </Link>
                <Link to="/dentist/patients">
                  <Button variant="outline" fullWidth className="justify-start">
                    <UserGroupIcon className="h-5 w-5 mr-3" />
                    View Patient Records
                  </Button>
                </Link>
                <Link to="/dentist/schedule">
                  <Button variant="outline" fullWidth className="justify-start">
                    <CalendarIcon className="h-5 w-5 mr-3" />
                    Manage Schedule
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DentistDashboard;

