/**
 * Admin Dashboard - BITE AI Platform
 * System-wide statistics and management overview
 */

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import { StatCard } from '../../components/features/StatCard';
import {
  UserGroupIcon,
  CalendarIcon,
  DocumentTextIcon,
  PhotoIcon,
  ChartBarIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  MapIcon,
  ArrowsPointingOutIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import api from '../../services/api';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetchDashboardData();
  }, [days]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, healthRes] = await Promise.all([
        api.get(`/accounts/dashboard/admin/?days=${days}`),
        api.get('/accounts/dashboard/admin/health/'),
      ]);
      
      setStats(statsRes);
      setHealth(healthRes);
    } catch (error) {
      console.error('Error fetching admin dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleCount = (role: string) => {
    if (!stats?.users?.by_role) return 0;
    const roleData = stats.users.by_role.find((r: any) => r.role === role);
    return roleData?.count || 0;
  };

  const getStatusCount = (statusType: string, status: string) => {
    if (!stats) return 0;
    const statusData = stats[statusType]?.by_status?.find((s: any) => s.status === status);
    return statusData?.count || 0;
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              System-wide overview and management
            </p>
          </div>
          
          {/* Time Period Filter */}
          <div className="flex gap-2">
            {[7, 30, 90].map((period) => (
              <button
                key={period}
                onClick={() => setDays(period)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  days === period
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {period} Days
              </button>
            ))}
          </div>
        </div>

        {/* System Health Alert */}
        {health && health.status === 'needs_attention' && (
          <Card className="border-l-4 border-alert-500">
            <div className="flex items-start gap-4">
              <ExclamationCircleIcon className="h-6 w-6 text-alert-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">System Attention Required</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                  {health.pending_reviews > 100 && `${health.pending_reviews} pending reviews. `}
                  {health.failed_uploads > 0 && `${health.failed_uploads} failed uploads. `}
                  {health.appointment_conflicts > 0 && `${health.appointment_conflicts} appointment conflicts detected.`}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <StatCard
            title="Total Users"
            value={stats?.overview?.total_users || 0}
            icon={UserGroupIcon}
            loading={loading}
          />
          <StatCard
            title="Total Appointments"
            value={stats?.overview?.total_appointments || 0}
            icon={CalendarIcon}
            loading={loading}
          />
          <StatCard
            title="Total Diagnoses"
            value={stats?.overview?.total_diagnoses || 0}
            icon={DocumentTextIcon}
            loading={loading}
          />
          <StatCard
            title="Total Images"
            value={stats?.overview?.total_images || 0}
            icon={PhotoIcon}
            loading={loading}
          />
          <StatCard
            title="Storage (MB)"
            value={health?.storage?.total_images_mb || 0}
            icon={ChartBarIcon}
            loading={loading}
          />
        </div>

        {/* AI Analysis Tools Section - NEW for Admin */}
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center space-x-3 mb-4">
            <SparklesIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">AI Analysis Tools (Admin View)</h2>
          </div>
          <p className="text-gray-600 dark:text-gray-300 mb-6 text-sm">
            Access advanced AI visualization tools for system-wide diagnosis monitoring
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* M12: Heatmap Visualization */}
            <Link
              to={stats?.overview?.total_diagnoses > 0 ? `/admin/heatmap/1` : '/admin/diagnosis-reviews'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <MapIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                  {stats?.overview?.total_diagnoses > 0 && (
                    <span className="text-xs text-green-600 dark:text-green-400 font-medium">Available</span>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Heatmap View</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Review AI detection regions across diagnoses
                </p>
              </div>
            </Link>

            {/* M14: Confidence Scores */}
            <Link
              to={stats?.overview?.total_diagnoses > 0 ? `/admin/confidence/1` : '/admin/diagnosis-reviews'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ChartBarIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  {stats?.overview?.total_diagnoses > 0 && (
                    <span className="text-xs text-green-600 dark:text-green-400 font-medium">Available</span>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Confidence Scores</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Monitor AI model accuracy metrics
                </p>
              </div>
            </Link>

            {/* M15: Image Comparison */}
            <Link
              to={stats?.overview?.total_diagnoses > 0 ? `/admin/image-comparison/1` : '/admin/image-reviews'}
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ArrowsPointingOutIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  {stats?.overview?.total_diagnoses > 0 && (
                    <span className="text-xs text-green-600 dark:text-green-400 font-medium">Available</span>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Image Comparison</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Compare X-rays for quality review
                </p>
              </div>
            </Link>

            {/* M16: System-wide Timeline */}
            <Link
              to="/admin/condition-timeline/1"
              className="group"
            >
              <div className="p-5 bg-white dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-blue-500 transition-all hover:shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg group-hover:scale-110 transition-transform">
                    <ClockIcon className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">View All</span>
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Patient Timelines</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Track system-wide health trends
                </p>
              </div>
            </Link>
          </div>

          {!stats?.overview?.total_diagnoses && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-300 text-center">
                AI analysis tools will be available once diagnoses are created in the system.
              </p>
            </div>
          )}
        </Card>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Users Overview */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Users by Role</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Patients</span>
                <span className="font-bold text-gray-900 dark:text-white">{getRoleCount('patient')}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Dentists</span>
                <span className="font-bold text-gray-900 dark:text-white">{getRoleCount('dentist')}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Admins</span>
                <span className="font-bold text-gray-900 dark:text-white">{getRoleCount('admin')}</span>
              </div>
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  New users ({days} days): <span className="font-semibold">{stats?.users?.new_users_count || 0}</span>
                </p>
              </div>
            </div>
            <Link to="/admin/users">
              <Button variant="outline" fullWidth className="mt-4">
                Manage Users
              </Button>
            </Link>
          </Card>

          {/* Appointments Overview */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Appointments</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircleIcon className="h-5 w-5 text-success-500" />
                  <span className="text-gray-700 dark:text-gray-300">Completed</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-white">{getStatusCount('appointments', 'completed')}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <ClockIcon className="h-5 w-5 text-warning-500" />
                  <span className="text-gray-700 dark:text-gray-300">Scheduled</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-white">{getStatusCount('appointments', 'scheduled')}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <ExclamationCircleIcon className="h-5 w-5 text-alert-500" />
                  <span className="text-gray-700 dark:text-gray-300">Cancelled</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-white">{getStatusCount('appointments', 'cancelled')}</span>
              </div>
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Upcoming: <span className="font-semibold">{stats?.appointments?.upcoming_count || 0}</span>
                </p>
              </div>
            </div>
          </Card>

          {/* System Health */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">System Health</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Pending Reviews</span>
                <span className={`font-bold ${health?.pending_reviews > 50 ? 'text-alert-600' : 'text-gray-900 dark:text-white'}`}>
                  {health?.pending_reviews || 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Failed Uploads</span>
                <span className={`font-bold ${health?.failed_uploads > 0 ? 'text-alert-600' : 'text-gray-900 dark:text-white'}`}>
                  {health?.failed_uploads || 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">Conflicts</span>
                <span className={`font-bold ${health?.appointment_conflicts > 0 ? 'text-alert-600' : 'text-gray-900 dark:text-white'}`}>
                  {health?.appointment_conflicts || 0}
                </span>
              </div>
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${
                  health?.status === 'healthy' 
                    ? 'bg-success-100 text-success-700 dark:bg-success-900 dark:text-success-300'
                    : 'bg-alert-100 text-alert-700 dark:bg-alert-900 dark:text-alert-300'
                }`}>
                  {health?.status === 'healthy' ? '✓ Healthy' : '⚠ Needs Attention'}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Diagnoses Stats */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">AI Diagnoses Overview</h2>
          <div className="grid md:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-300">Total</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.overview?.total_diagnoses || 0}
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-300">Recent ({days} days)</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.diagnoses?.recent_count || 0}
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-300">Avg Confidence</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.diagnoses?.average_confidence || 0}%
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-300">Pending</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {health?.pending_reviews || 0}
              </p>
            </div>
          </div>
        </Card>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6">
          <Link to="/admin/users">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-lg">
                  <UserGroupIcon className="h-8 w-8 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">User Management</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Manage all users</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/admin/analytics">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-secondary-100 dark:bg-secondary-900 rounded-lg">
                  <ChartBarIcon className="h-8 w-8 text-secondary-600 dark:text-secondary-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Analytics</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">View detailed reports</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/admin/system-status">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-success-100 dark:bg-success-900 rounded-lg">
                  <CheckCircleIcon className="h-8 w-8 text-success-600 dark:text-success-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">System Status</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Monitor system health</p>
                </div>
              </div>
            </Card>
          </Link>

          {/* New quick actions */}
          <Link to="/admin/image-reviews">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-secondary-100 dark:bg-secondary-900 rounded-lg">
                  <PhotoIcon className="h-8 w-8 text-secondary-600 dark:text-secondary-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Image Reviews</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Review and edit uploaded images</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link to="/admin/diagnosis-reviews">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-warning-100 dark:bg-warning-900 rounded-lg">
                  <DocumentTextIcon className="h-8 w-8 text-warning-600 dark:text-warning-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Diagnosis Reviews</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Manually review and approve</p>
                </div>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
