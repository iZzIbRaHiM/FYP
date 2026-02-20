import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/features/StatCard';
import Card from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import {
  PhotoIcon,
  DocumentTextIcon,
  CalendarIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  MapIcon,
  ChartBarIcon,
  ArrowsPointingOutIcon,
  ClockIcon as TimelineIcon,
  BeakerIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';

// Helper to normalize list-like API responses and avoid rendering error objects
const toArray = (data: any): any[] => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
};

// Ensure we always render a string in badges
const asLabel = (val: any): string => {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    // our backend error shape: { code, message, status, errors }
    return val.message || val.status || 'Unknown';
  }
  return String(val ?? 'Unknown');
};

const PatientDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalImages: 0,
    pendingReports: 0,
    completedReports: 0,
    upcomingAppointments: 0,
  });
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch images
      const imagesResponse = await api.get('/images/');
      const images = toArray(imagesResponse);

      // Fetch diagnoses
      const diagnosesResponse = await api.get('/diagnoses/');
      const diagnoses = toArray(diagnosesResponse);

      // Fetch upcoming appointments using server-side logic
      const upcomingResponse = await api.get('/appointments/appointments/upcoming/');
      const upcomingFromServer = toArray(upcomingResponse);

      // Calculate stats (support both legacy and new status enums)
      const pendingDiagnoses = diagnoses.filter((d: any) =>
        ['pending', 'PENDING_REVIEW'].includes(String(d.status))
      );
      const completedDiagnoses = diagnoses.filter((d: any) =>
        ['validated', 'CONFIRMED', 'REVIEWED'].includes(String(d.status))
      );

      setStats({
        totalImages: images.length,
        pendingReports: pendingDiagnoses.length,
        completedReports: completedDiagnoses.length,
        upcomingAppointments: upcomingFromServer.length,
      });

      setRecentReports(diagnoses.slice(0, 5));
      setUpcomingAppointments(upcomingFromServer.slice(0, 3));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // On any failure, keep safe defaults
      setStats((s) => ({ ...s, upcomingAppointments: 0 }));
      setRecentReports([]);
      setUpcomingAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: any) => {
    const label = asLabel(status);
    const statusMap: Record<string, { variant: any; label: string }> = {
      pending: { variant: 'warning', label: 'Pending Review' },
      PENDING_REVIEW: { variant: 'warning', label: 'Pending Review' },
      validated: { variant: 'success', label: 'Completed' },
      CONFIRMED: { variant: 'success', label: 'Completed' },
      REVIEWED: { variant: 'success', label: 'Reviewed' },
      rejected: { variant: 'error', label: 'Rejected' },
      REJECTED: { variant: 'error', label: 'Rejected' },
    };
    const config = statusMap[label] || { variant: 'neutral', label };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white">Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">Welcome back! Here's your overview.</p>
          </div>
          <Link to="/patient/upload">
            <Button>
              <PhotoIcon className="h-5 w-5 mr-2" />
              Upload New Image
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Images Uploaded"
            value={stats.totalImages}
            icon={PhotoIcon}
            loading={loading}
          />
          <StatCard
            title="Pending Reports"
            value={stats.pendingReports}
            icon={ClockIcon}
            loading={loading}
          />
          <StatCard
            title="Completed Reports"
            value={stats.completedReports}
            icon={CheckCircleIcon}
            loading={loading}
          />
          <StatCard
            title="Upcoming Appointments"
            value={stats.upcomingAppointments}
            icon={CalendarIcon}
            loading={loading}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* AI Analysis Tools Section - NEW */}
          <div className="lg:col-span-3">
            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-center space-x-3 mb-4">
                <SparklesIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">AI Analysis Tools</h2>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm">
                Explore your dental diagnoses with advanced AI visualization and analysis tools
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* M12: Heatmap Visualization */}
                <Link
                  to={recentReports.length > 0 ? `/patient/heatmap/${recentReports[0].id}` : '/patient/reports'}
                  className="group"
                >
                  <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg group-hover:scale-110 transition-transform">
                        <MapIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
                      </div>
                      {recentReports.length > 0 && (
                        <Badge variant="success" className="text-xs">Available</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Heatmap View</h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      See AI detection regions with color-coded severity levels
                    </p>
                  </div>
                </Link>

                {/* M14: Confidence Scores */}
                <Link
                  to={recentReports.length > 0 ? `/patient/confidence/${recentReports[0].id}` : '/patient/reports'}
                  className="group"
                >
                  <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg group-hover:scale-110 transition-transform">
                        <ChartBarIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                      </div>
                      {recentReports.length > 0 && (
                        <Badge variant="success" className="text-xs">Available</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Confidence Scores</h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      View AI model confidence levels and accuracy metrics
                    </p>
                  </div>
                </Link>

                {/* M15: Image Comparison */}
                <Link
                  to={recentReports.length > 0 ? `/patient/image-comparison/${recentReports[0].id}` : '/patient/reports'}
                  className="group"
                >
                  <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg group-hover:scale-110 transition-transform">
                        <ArrowsPointingOutIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                      </div>
                      {recentReports.length > 0 && (
                        <Badge variant="success" className="text-xs">Available</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Compare Images</h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Side-by-side or overlay comparison of your X-rays
                    </p>
                  </div>
                </Link>

                {/* M16: Condition Timeline */}
                <Link
                  to={`/patient/condition-timeline/1`}
                  className="group"
                >
                  <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg group-hover:scale-110 transition-transform">
                        <TimelineIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <Badge variant="info" className="text-xs">View All</Badge>
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Progression Timeline</h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Track your dental health changes over time
                    </p>
                  </div>
                </Link>
              </div>

              {recentReports.length === 0 && (
                <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-300 text-center">
                    📸 Upload your first dental image to unlock AI analysis tools
                  </p>
                </div>
              )}
            </Card>
          </div>

          {/* Recent Reports */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Reports</h2>
                <Link to="/patient/reports">
                  <Button variant="outline" size="sm">
                    View All
                  </Button>
                </Link>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-20 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : recentReports.length > 0 ? (
                <div className="space-y-4">
                  {recentReports.map((report) => (
                    <div
                      key={report.id}
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 hover:shadow-sm transition-all"
                    >
                      <Link
                        to={`/patient/reports/${report.id}`}
                        className="block"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3 flex-1">
                            <div className="p-2 bg-primary-50 dark:bg-primary-900/30 rounded-lg">
                              <DocumentTextIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-medium text-gray-900 dark:text-white">
                                {report.diagnosis_result || 'Dental Analysis'}
                              </h3>
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Uploaded {format(new Date(report.created_at), 'MMM dd, yyyy')}
                              </p>
                            </div>
                          </div>
                          <div>{getStatusBadge(report.status)}</div>
                        </div>
                      </Link>
                      
                      {/* Quick Actions for Module 3 Screens */}
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Quick Analysis:</p>
                        <div className="flex flex-wrap gap-2">
                          <Link to={`/patient/heatmap/${report.id}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              <MapIcon className="h-3 w-3 mr-1" />
                              Heatmap
                            </Button>
                          </Link>
                          <Link to={`/patient/confidence/${report.id}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              <ChartBarIcon className="h-3 w-3 mr-1" />
                              Confidence
                            </Button>
                          </Link>
                          <Link to={`/patient/image-comparison/${report.id}`}>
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
                  <DocumentTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">No reports yet</p>
                  <Link to="/patient/upload">
                    <Button variant="outline" size="sm" className="mt-4">
                      Upload Your First Image
                    </Button>
                  </Link>
                </div>
              )}
            </Card>
          </div>

          {/* Upcoming Appointments */}
          <div className="lg:col-span-1">
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Appointments</h2>
                <Link to="/patient/appointments">
                  <Button variant="outline" size="sm">
                    View All
                  </Button>
                </Link>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-24 bg-gray-200 rounded-lg"></div>
                    </div>
                  ))}
                </div>
              ) : upcomingAppointments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => {
                    const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
                    return (
                      <div
                        key={appointment.id}
                        className="p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 rounded-lg"
                      >
                        <div className="flex items-center space-x-3 mb-2">
                          <CalendarIcon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          <span className="font-medium text-gray-900 dark:text-white">
                            {format(appointmentDateTime, 'MMM dd, yyyy')}
                          </span>
                        </div>
                        <div className="flex items-center space-x-3 text-sm text-gray-600 dark:text-gray-300">
                          <ClockIcon className="h-4 w-4" />
                          <span>{format(appointmentDateTime, 'h:mm a')}</span>
                        </div>
                        {appointment.dentist && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                            Dr. {appointment.dentist.first_name} {appointment.dentist.last_name}
                          </p>
                        )}
                        {appointment.reason && (
                          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{appointment.reason}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm">No upcoming appointments</p>
                </div>
              )}
            </Card>

            {/* Quick Actions */}
            <Card className="mt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link to="/patient/upload">
                  <Button variant="outline" fullWidth className="justify-start">
                    <PhotoIcon className="h-5 w-5 mr-3" />
                    Upload New Image
                  </Button>
                </Link>
                <Link to="/patient/appointments">
                  <Button variant="outline" fullWidth className="justify-start">
                    <CalendarIcon className="h-5 w-5 mr-3" />
                    Book Appointment
                  </Button>
                </Link>
                <Link to="/patient/condition-timeline/1">
                  <Button variant="outline" fullWidth className="justify-start">
                    <TimelineIcon className="h-5 w-5 mr-3" />
                    View Health Timeline
                  </Button>
                </Link>
                <Link to="/patient/feedback">
                  <Button variant="outline" fullWidth className="justify-start">
                    <ExclamationCircleIcon className="h-5 w-5 mr-3" />
                    Give Feedback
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

export default PatientDashboard;

