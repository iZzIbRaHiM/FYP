/**
 * Admin AI Performance - BITE AI Platform
 * Monitor and analyze AI model performance
 */

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import {
  CpuChipIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  ServerIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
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
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface AIPerformanceData {
  overview: {
    total_diagnoses: number;
    accuracy_rate: number;
    avg_confidence: number;
    processing_time: number;
    error_rate: number;
    false_positives: number;
    false_negatives: number;
  };
  accuracy_trends: Array<{
    date: string;
    accuracy: number;
    confidence: number;
    diagnoses_count: number;
  }>;
  diagnosis_breakdown: Array<{
    diagnosis_type: string;
    count: number;
    accuracy: number;
    avg_confidence: number;
  }>;
  performance_metrics: Array<{
    date: string;
    processing_time: number;
    memory_usage: number;
    cpu_usage: number;
  }>;
  error_analysis: Array<{
    error_type: string;
    count: number;
    percentage: number;
  }>;
  model_versions: Array<{
    version: string;
    accuracy: number;
    deployment_date: string;
    diagnoses_count: number;
  }>;
}

const AIPerformance: React.FC = () => {
  const [data, setData] = useState<AIPerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchPerformanceData();
  }, [dateRange]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/admin/ai-performance/?days=${dateRange}`);
      setData(response.data);
    } catch (error) {
      console.error('Error fetching AI performance data:', error);
      toast.error('Failed to load AI performance data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPerformanceData();
    setRefreshing(false);
    toast.success('Performance data refreshed');
  };

  const exportReport = async () => {
    try {
      const response = await api.get(`/admin/ai-performance/export/?days=${dateRange}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ai-performance-report-${dateRange}days.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Report exported successfully');
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Failed to export report');
    }
  };

  const retrainModel = async () => {
    try {
      await api.post('/admin/ai-performance/retrain/');
      toast.success('Model retraining initiated');
    } catch (error) {
      console.error('Error retraining model:', error);
      toast.error('Failed to initiate model retraining');
    }
  };

  // Chart data preparation
  const accuracyTrendData = {
    labels: data?.accuracy_trends?.map(item => format(new Date(item.date), 'MMM dd')) || [],
    datasets: [
      {
        label: 'Accuracy (%)',
        data: data?.accuracy_trends?.map(item => item.accuracy) || [],
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Avg Confidence (%)',
        data: data?.accuracy_trends?.map(item => item.confidence) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const diagnosisBreakdownData = {
    labels: data?.diagnosis_breakdown?.map(item => item.diagnosis_type) || [],
    datasets: [
      {
        label: 'Accuracy (%)',
        data: data?.diagnosis_breakdown?.map(item => item.accuracy) || [],
        backgroundColor: 'rgba(139, 92, 246, 0.8)',
        borderColor: 'rgb(139, 92, 246)',
        borderWidth: 1,
      },
    ],
  };

  const performanceMetricsData = {
    labels: data?.performance_metrics?.map(item => format(new Date(item.date), 'MMM dd')) || [],
    datasets: [
      {
        label: 'Processing Time (ms)',
        data: data?.performance_metrics?.map(item => item.processing_time) || [],
        borderColor: 'rgb(236, 72, 153)',
        backgroundColor: 'rgba(236, 72, 153, 0.1)',
        tension: 0.4,
        yAxisID: 'y',
      },
      {
        label: 'Memory Usage (%)',
        data: data?.performance_metrics?.map(item => item.memory_usage) || [],
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.4,
        yAxisID: 'y1',
      },
    ],
  };

  const errorAnalysisData = {
    labels: data?.error_analysis?.map(item => item.error_type) || [],
    datasets: [
      {
        data: data?.error_analysis?.map(item => item.count) || [],
        backgroundColor: [
          'rgba(239, 68, 68, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(139, 92, 246, 0.8)',
        ],
        borderWidth: 2,
        borderColor: '#fff',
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
        beginAtZero: true,
      },
    },
  };

  const performanceChartOptions = {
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
              AI Performance
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Monitor AI model performance and accuracy metrics
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
              leftIcon={<ArrowTrendingUpIcon className="h-4 w-4" />}
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button
              variant="outline"
              onClick={retrainModel}
              leftIcon={<CpuChipIcon className="h-4 w-4" />}
            >
              Retrain Model
            </Button>
            <Button
              onClick={exportReport}
              leftIcon={<DocumentArrowDownIcon className="h-4 w-4" />}
            >
              Export Report
            </Button>
          </div>
        </div>

        {/* Performance Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircleIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Accuracy Rate
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.accuracy_rate || 0}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <EyeIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Avg Confidence
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.avg_confidence || 0}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Avg Processing Time
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.processing_time || 0}ms
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Error Rate
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.error_rate || 0}%
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Diagnoses
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.total_diagnoses || 0}
                </p>
              </div>
              <ServerIcon className="h-8 w-8 text-gray-400" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  False Positives
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.false_positives || 0}
                </p>
              </div>
              <ArrowTrendingUpIcon className="h-8 w-8 text-orange-400" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  False Negatives
                </p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {data?.overview?.false_negatives || 0}
                </p>
              </div>
              <ArrowTrendingDownIcon className="h-8 w-8 text-red-400" />
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Accuracy Trends */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              Accuracy & Confidence Trends
            </h3>
            <Line data={accuracyTrendData} options={chartOptions} />
          </Card>

          {/* Diagnosis Breakdown */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              Accuracy by Diagnosis Type
            </h3>
            <Bar data={diagnosisBreakdownData} options={chartOptions} />
          </Card>

          {/* Performance Metrics */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              Processing Performance
            </h3>
            <Line data={performanceMetricsData} options={performanceChartOptions} />
          </Card>

          {/* Error Analysis */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              Error Distribution
            </h3>
            <div className="h-64">
              <Doughnut 
                data={errorAnalysisData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom' as const,
                    },
                  },
                }}
              />
            </div>
          </Card>
        </div>

        {/* Model Versions */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Model Version Performance
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Version
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Accuracy
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Deployment Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Diagnoses Count
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {data?.model_versions?.map((version, index) => (
                  <tr key={version.version} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {version.version}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          version.accuracy >= 90 ? 'bg-green-500' :
                          version.accuracy >= 80 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}></div>
                        {version.accuracy}%
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {format(new Date(version.deployment_date), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {version.diagnoses_count.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        index === 0 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                      }`}>
                        {index === 0 ? 'Active' : 'Archived'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AIPerformance;
