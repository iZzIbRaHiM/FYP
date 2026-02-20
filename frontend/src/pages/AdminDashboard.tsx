/**
 * Admin Dashboard Page
 * Displays comprehensive statistics and system health for administrators
 */
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../utils/errorHandler';

interface DashboardStats {
  overview: {
    total_users: number;
    total_appointments: number;
    total_diagnoses: number;
    total_images: number;
    total_reports: number;
  };
  users: {
    by_role: Array<{ role: string; count: number }>;
    new_users_count: number;
  };
  appointments: {
    by_status: Array<{ status: string; count: number }>;
    recent_count: number;
    upcoming_count: number;
  };
  diagnoses: {
    by_severity: Array<{ severity: string; count: number }>;
    recent_count: number;
    average_confidence: number;
  };
  trends: {
    daily_appointments: Array<{ date: string; count: number }>;
    daily_diagnoses: Array<{ date: string; count: number }>;
  };
}

interface SystemHealth {
  pending_reviews: number;
  failed_uploads: number;
  appointment_conflicts: number;
  status: string;
}

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsResponse, healthResponse] = await Promise.all([
        api.get('/accounts/dashboard/admin/'),
        api.get('/accounts/dashboard/admin/health/'),
      ]);
      
      setStats(statsResponse.data);
      setHealth(healthResponse.data);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to load dashboard data'));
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

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">Comprehensive platform statistics and health monitoring</p>
      </div>

      {/* System Health Alert */}
      {health && health.status !== 'healthy' && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="text-yellow-800 font-semibold mb-2">System Needs Attention</h3>
          <ul className="text-yellow-700 text-sm space-y-1">
            {health.pending_reviews > 0 && (
              <li>• {health.pending_reviews} diagnoses pending review</li>
            )}
            {health.failed_uploads > 0 && (
              <li>• {health.failed_uploads} failed uploads</li>
            )}
            {health.appointment_conflicts > 0 && (
              <li>• {health.appointment_conflicts} appointment conflicts</li>
            )}
          </ul>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats?.overview.total_users || 0}
          icon="👥"
          color="blue"
        />
        <StatCard
          title="Appointments"
          value={stats?.overview.total_appointments || 0}
          icon="📅"
          color="green"
        />
        <StatCard
          title="Diagnoses"
          value={stats?.overview.total_diagnoses || 0}
          icon="🔬"
          color="purple"
        />
        <StatCard
          title="Images"
          value={stats?.overview.total_images || 0}
          icon="🖼️"
          color="indigo"
        />
        <StatCard
          title="Reports"
          value={stats?.overview.total_reports || 0}
          icon="📄"
          color="pink"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Users by Role */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Users by Role</h2>
          <div className="space-y-3">
            {stats?.users.by_role.map((item) => (
              <div key={item.role} className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300 capitalize">{item.role}s</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{item.count}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              New users this month: <span className="font-semibold">{stats?.users.new_users_count}</span>
            </p>
          </div>
        </div>

        {/* Appointments by Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Appointments by Status</h2>
          <div className="space-y-3">
            {stats?.appointments.by_status.map((item) => (
              <div key={item.status} className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300 capitalize">{item.status.replace('_', ' ')}</span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{item.count}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Upcoming: <span className="font-semibold">{stats?.appointments.upcoming_count}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Diagnoses by Severity */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Diagnoses by Severity</h2>
          <div className="space-y-3">
            {stats?.diagnoses.by_severity.map((item) => (
              <div key={item.severity} className="flex justify-between items-center">
                <span className={`capitalize ${getSeverityColor(item.severity)}`}>
                  {item.severity}
                </span>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{item.count}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Average Confidence: <span className="font-semibold">{stats?.diagnoses.average_confidence}%</span>
            </p>
          </div>
        </div>

        {/* System Health */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">System Health</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-300">Status</span>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                health?.status === 'healthy' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {health?.status}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-300">Pending Reviews</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{health?.pending_reviews}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-300">Failed Uploads</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{health?.failed_uploads}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-300">Appointment Conflicts</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{health?.appointment_conflicts}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    pink: 'bg-pink-50 text-pink-600',
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{value.toLocaleString()}</p>
        </div>
        <div className={`text-4xl ${colorClasses[color as keyof typeof colorClasses]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

const getSeverityColor = (severity: string): string => {
  switch (severity.toUpperCase()) {
    case 'NORMAL':
      return 'text-green-600';
    case 'MILD':
      return 'text-yellow-600';
    case 'MODERATE':
      return 'text-orange-600';
    case 'SEVERE':
      return 'text-red-600';
    default:
      return 'text-gray-600';
  }
};

export default AdminDashboard;

