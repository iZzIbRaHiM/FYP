/**
 * Admin System Status - BITE AI Platform
 * Monitor system health and infrastructure status
 */

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import {
  ServerIcon,
  CircleStackIcon,
  GlobeAltIcon,
  CpuChipIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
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
import api from '../../services/api';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface SystemStatus {
  overview: {
    overall_status: 'healthy' | 'warning' | 'critical';
    uptime: number;
    last_restart: string;
    active_users: number;
    pending_requests: number;
  };
  services: Array<{
    name: string;
    status: 'running' | 'stopped' | 'error';
    uptime: number;
    memory_usage: number;
    cpu_usage: number;
    response_time: number;
    last_check: string;
  }>;
  infrastructure: {
    database: {
      status: 'connected' | 'disconnected' | 'slow';
      connections: number;
      query_time: number;
      size: number;
    };
    storage: {
      total: number;
      used: number;
      available: number;
      usage_percentage: number;
    };
    memory: {
      total: number;
      used: number;
      available: number;
      usage_percentage: number;
    };
    cpu: {
      cores: number;
      usage_percentage: number;
      load_average: number[];
    };
  };
  performance_metrics: Array<{
    timestamp: string;
    response_time: number;
    memory_usage: number;
    cpu_usage: number;
    active_connections: number;
  }>;
  recent_events: Array<{
    id: string;
    timestamp: string;
    type: 'info' | 'warning' | 'error' | 'success';
    message: string;
    service?: string;
  }>;
}

const SystemStatus: React.FC = () => {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchSystemStatus();
    
    if (autoRefresh) {
      const interval = setInterval(fetchSystemStatus, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchSystemStatus = async () => {
    try {
      if (!loading) setRefreshing(true);
      const response = await api.get('/admin/system-status/');
      setStatus(response.data);
    } catch (error) {
      console.error('Error fetching system status:', error);
      toast.error('Failed to load system status');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const restartService = async (serviceName: string) => {
    try {
      await api.post(`/admin/system-status/restart-service/`, { service: serviceName });
      toast.success(`${serviceName} service restart initiated`);
      setTimeout(fetchSystemStatus, 2000); // Refresh after 2 seconds
    } catch (error) {
      console.error('Error restarting service:', error);
      toast.error(`Failed to restart ${serviceName} service`);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'running':
      case 'connected':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'warning':
      case 'slow':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'critical':
      case 'error':
      case 'stopped':
      case 'disconnected':
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      default:
        return <ClockIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'running':
      case 'connected':
        return 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-200';
      case 'warning':
      case 'slow':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-200';
      case 'critical':
      case 'error':
      case 'stopped':
      case 'disconnected':
        return 'text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-200';
      default:
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Chart data
  const performanceData = {
    labels: status?.performance_metrics?.map(item => 
      format(new Date(item.timestamp), 'HH:mm')
    ) || [],
    datasets: [
      {
        label: 'Response Time (ms)',
        data: status?.performance_metrics?.map(item => item.response_time) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        yAxisID: 'y',
      },
      {
        label: 'Memory Usage (%)',
        data: status?.performance_metrics?.map(item => item.memory_usage) || [],
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
        yAxisID: 'y1',
      },
      {
        label: 'CPU Usage (%)',
        data: status?.performance_metrics?.map(item => item.cpu_usage) || [],
        borderColor: 'rgb(236, 72, 153)',
        backgroundColor: 'rgba(236, 72, 153, 0.1)',
        tension: 0.4,
        yAxisID: 'y1',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        beginAtZero: true,
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        beginAtZero: true,
        max: 100,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
              System Status
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Monitor system health and infrastructure performance
            </p>
          </div>
          <div className="flex gap-3 items-center">
            <div className="flex items-center">
              <input
                id="auto-refresh"
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="auto-refresh" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                Auto-refresh
              </label>
            </div>
            <Button
              variant="outline"
              onClick={fetchSystemStatus}
              disabled={refreshing}
              leftIcon={<ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />}
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* System Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="p-6">
            <div className="flex items-center">
              {getStatusIcon(status?.overview?.overall_status || 'unknown')}
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Overall Status
                </p>
                <p className={`text-lg font-semibold ${getStatusColor(status?.overview?.overall_status || 'unknown').split(' ')[0]}`}>
                  {status?.overview?.overall_status?.toUpperCase()}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Uptime
                </p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {formatUptime(status?.overview?.uptime || 0)}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <GlobeAltIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Active Users
                </p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {status?.overview?.active_users || 0}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <ChartBarIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Pending Requests
                </p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {status?.overview?.pending_requests || 0}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <ServerIcon className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Last Restart
                </p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {status?.overview?.last_restart ? 
                    format(new Date(status.overview.last_restart), 'MMM dd, HH:mm') : 
                    'N/A'
                  }
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Infrastructure Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Services Status */}
          <Card>
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Services Status
              </h3>
            </div>
            <div className="p-6 space-y-4">
              {status?.services?.map((service) => (
                <div key={service.name} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center">
                    {getStatusIcon(service.status)}
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {service.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Uptime: {formatUptime(service.uptime)} | CPU: {service.cpu_usage}% | Mem: {service.memory_usage}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(service.status)}`}>
                      {service.status}
                    </span>
                    {service.status !== 'running' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => restartService(service.name)}
                      >
                        Restart
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Infrastructure Resources */}
          <Card>
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Infrastructure Resources
              </h3>
            </div>
            <div className="p-6 space-y-6">
              {/* Database */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Database</span>
                  </div>
                  {getStatusIcon(status?.infrastructure?.database?.status || 'unknown')}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Connections: {status?.infrastructure?.database?.connections} | 
                  Query Time: {status?.infrastructure?.database?.query_time}ms | 
                  Size: {formatBytes(status?.infrastructure?.database?.size || 0)}
                </div>
              </div>

              {/* Storage */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">Storage</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {status?.infrastructure?.storage?.usage_percentage}% used
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                  <div 
                    className={`h-2 rounded-full ${
                      (status?.infrastructure?.storage?.usage_percentage || 0) > 90 ? 'bg-red-600' :
                      (status?.infrastructure?.storage?.usage_percentage || 0) > 75 ? 'bg-yellow-600' : 'bg-green-600'
                    }`}
                    style={{ width: `${status?.infrastructure?.storage?.usage_percentage || 0}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {formatBytes(status?.infrastructure?.storage?.used || 0)} / {formatBytes(status?.infrastructure?.storage?.total || 0)}
                </div>
              </div>

              {/* Memory */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">Memory</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {status?.infrastructure?.memory?.usage_percentage}% used
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                  <div 
                    className={`h-2 rounded-full ${
                      (status?.infrastructure?.memory?.usage_percentage || 0) > 90 ? 'bg-red-600' :
                      (status?.infrastructure?.memory?.usage_percentage || 0) > 75 ? 'bg-yellow-600' : 'bg-green-600'
                    }`}
                    style={{ width: `${status?.infrastructure?.memory?.usage_percentage || 0}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {formatBytes(status?.infrastructure?.memory?.used || 0)} / {formatBytes(status?.infrastructure?.memory?.total || 0)}
                </div>
              </div>

              {/* CPU */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <CpuChipIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      CPU ({status?.infrastructure?.cpu?.cores} cores)
                    </span>
                  </div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {status?.infrastructure?.cpu?.usage_percentage}% used
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                  <div 
                    className={`h-2 rounded-full ${
                      (status?.infrastructure?.cpu?.usage_percentage || 0) > 90 ? 'bg-red-600' :
                      (status?.infrastructure?.cpu?.usage_percentage || 0) > 75 ? 'bg-yellow-600' : 'bg-green-600'
                    }`}
                    style={{ width: `${status?.infrastructure?.cpu?.usage_percentage || 0}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Load Average: {status?.infrastructure?.cpu?.load_average?.join(', ')}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Performance Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
            Performance Metrics (Last 24 Hours)
          </h3>
          <Line data={performanceData} options={chartOptions} />
        </Card>

        {/* Recent Events */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Events
            </h3>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-80 overflow-y-auto">
            {status?.recent_events?.map((event) => (
              <div key={event.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    {getStatusIcon(event.type)}
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {event.message}
                    </p>
                    <div className="mt-1 flex items-center text-xs text-gray-500 dark:text-gray-400">
                      <span>{format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm:ss')}</span>
                      {event.service && (
                        <>
                          <span className="mx-2">•</span>
                          <span>{event.service}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default SystemStatus;
