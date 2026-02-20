/**
 * M16: Condition Progression Timeline Screen
 * SRS Requirements: FR-XAI-018, FR-XAI-019, FR-XAI-020
 * 
 * Features:
 * - Historical condition timeline with visual progression
 * - Interactive timeline navigation
 * - Condition comparison across time periods
 * - Statistical trends and charts
 * - Export timeline data
 * - Filtering by condition type and date range
 * - Accessibility for patients, dentists, and admins
 */

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChartBarIcon,
  MinusIcon,
  ArrowDownTrayIcon,
  FunnelIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import api from '../../services/api';

interface TimelineEntry {
  id: number;
  date: string;
  diagnosis_id: number;
  image_url: string;
  conditions: ConditionRecord[];
  overall_status: 'improved' | 'stable' | 'worsened' | 'new';
  notes?: string;
  dentist_review?: string;
}

interface ConditionRecord {
  id: number;
  name: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  confidence: number;
  location: string;
  trend?: 'improving' | 'stable' | 'worsening' | 'new';
  previous_severity?: string;
}

interface TimelineData {
  patient_id: number;
  entries: TimelineEntry[];
  summary: {
    total_diagnoses: number;
    date_range: { start: string; end: string };
    conditions_tracked: string[];
    overall_trend: 'improving' | 'stable' | 'worsening';
  };
}

type TimelineView = 'timeline' | 'chart' | 'comparison';

const ConditionProgressionTimeline: React.FC = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();

  // State
  const [view, setView] = useState<TimelineView>('timeline');
  const [selectedEntry, setSelectedEntry] = useState<number | null>(null);
  const [selectedConditionFilter, setSelectedConditionFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [comparisonMode, setComparisonMode] = useState(false);
  const [comparisonEntries, setComparisonEntries] = useState<number[]>([]);

  // Fetch timeline data
  const { data: timelineData, isLoading } = useQuery<TimelineData>({
    queryKey: ['conditionTimeline', patientId, dateRange],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateRange.start) params.append('start_date', dateRange.start);
      if (dateRange.end) params.append('end_date', dateRange.end);
      
      const response = await api.get(`/patients/${patientId}/condition-timeline/?${params}`);
      return response.data;
    },
    enabled: !!patientId,
    // Mock data for development
    placeholderData: {
      patient_id: Number(patientId) || 1,
      entries: [
        {
          id: 1,
          date: '2024-01-15T10:00:00Z',
          diagnosis_id: 101,
          image_url: '/api/placeholder/200/150',
          overall_status: 'new',
          conditions: [
            {
              id: 1,
              name: 'Dental Caries',
              severity: 'Moderate',
              confidence: 0.92,
              location: 'Upper Right Molar',
              trend: 'new',
            },
            {
              id: 2,
              name: 'Gingivitis',
              severity: 'Mild',
              confidence: 0.85,
              location: 'Lower Left Gum',
              trend: 'new',
            },
          ],
          notes: 'Initial diagnosis - recommended treatment plan initiated',
        },
        {
          id: 2,
          date: '2024-02-01T10:00:00Z',
          diagnosis_id: 102,
          image_url: '/api/placeholder/200/150',
          overall_status: 'stable',
          conditions: [
            {
              id: 3,
              name: 'Dental Caries',
              severity: 'Moderate',
              confidence: 0.90,
              location: 'Upper Right Molar',
              trend: 'stable',
              previous_severity: 'Moderate',
            },
            {
              id: 4,
              name: 'Gingivitis',
              severity: 'Mild',
              confidence: 0.82,
              location: 'Lower Left Gum',
              trend: 'improving',
              previous_severity: 'Mild',
            },
          ],
          notes: 'Follow-up after 2 weeks of treatment',
          dentist_review: 'Patient responding well to treatment',
        },
        {
          id: 3,
          date: '2024-03-01T10:00:00Z',
          diagnosis_id: 103,
          image_url: '/api/placeholder/200/150',
          overall_status: 'improved',
          conditions: [
            {
              id: 5,
              name: 'Dental Caries',
              severity: 'Mild',
              confidence: 0.88,
              location: 'Upper Right Molar',
              trend: 'improving',
              previous_severity: 'Moderate',
            },
            {
              id: 6,
              name: 'Gingivitis',
              severity: 'Mild',
              confidence: 0.75,
              location: 'Lower Left Gum',
              trend: 'improving',
              previous_severity: 'Mild',
            },
          ],
          notes: 'Significant improvement observed',
          dentist_review: 'Continue current treatment plan',
        },
        {
          id: 4,
          date: '2024-04-01T10:00:00Z',
          diagnosis_id: 104,
          image_url: '/api/placeholder/200/150',
          overall_status: 'improved',
          conditions: [
            {
              id: 7,
              name: 'Tooth Discoloration',
              severity: 'Mild',
              confidence: 0.78,
              location: 'Front Tooth',
              trend: 'new',
            },
          ],
          notes: 'Previous conditions resolved, new minor issue detected',
          dentist_review: 'Excellent progress, cosmetic treatment recommended',
        },
      ],
      summary: {
        total_diagnoses: 4,
        date_range: { start: '2024-01-15', end: '2024-04-01' },
        conditions_tracked: ['Dental Caries', 'Gingivitis', 'Tooth Discoloration'],
        overall_trend: 'improving',
      },
    },
  });

  // Filter entries by condition
  const filteredEntries = timelineData?.entries.filter((entry: TimelineEntry) => {
    if (selectedConditionFilter === 'all') return true;
    return entry.conditions.some((c: ConditionRecord) => c.name === selectedConditionFilter);
  });

  // Toggle comparison selection
  const toggleComparisonEntry = (entryId: number) => {
    setComparisonEntries((prev) => {
      if (prev.includes(entryId)) {
        return prev.filter((id) => id !== entryId);
      } else if (prev.length < 3) {
        return [...prev, entryId];
      }
      return prev;
    });
  };

  // Export timeline
  const handleExport = () => {
    alert('Export functionality will be implemented with backend support');
  };

  // Get trend icon
  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case 'improving':
        return <ChartBarIcon className="w-4 h-4 text-green-600" />;
      case 'worsening':
        return <ChartBarIcon className="w-4 h-4 text-red-600" />;
      case 'stable':
        return <MinusIcon className="w-4 h-4 text-yellow-600" />;
      case 'new':
        return <ExclamationCircleIcon className="w-4 h-4 text-blue-600" />;
      default:
        return null;
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const badges = {
      improved: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
      stable: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
      worsened: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
      new: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    };
    return badges[status as keyof typeof badges] || badges.new;
  };

  if (isLoading) {
    return (
      <DashboardLayout role="patient">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Back
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Condition Progression Timeline
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Track your dental health over time
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setComparisonMode(!comparisonMode)}
              className={`flex items-center px-4 py-2 rounded-lg ${
                comparisonMode
                  ? 'bg-blue-600 text-white'
                  : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
              }`}
            >
              <EyeIcon className="w-4 h-4 mr-2" />
              {comparisonMode ? 'Exit Comparison' : 'Compare'}
            </button>
            <button
              onClick={handleExport}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <ArrowDownTrayIcon className="w-4 h-4 mr-2" />
              Export
            </button>
          </div>
        </div>

        {/* Summary Card */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Diagnoses</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {timelineData?.summary.total_diagnoses || 0}
                </p>
              </div>
              <CalendarIcon className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Conditions Tracked</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {timelineData?.summary.conditions_tracked.length || 0}
                </p>
              </div>
              <FunnelIcon className="w-8 h-8 text-purple-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Overall Trend</p>
                <div className="flex items-center space-x-2 mt-1">
                  {getTrendIcon(timelineData?.summary.overall_trend)}
                  <p className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                    {timelineData?.summary.overall_trend || 'stable'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Date Range</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white mt-1">
                  {timelineData?.summary.date_range.start
                    ? new Date(timelineData.summary.date_range.start).toLocaleDateString()
                    : 'N/A'}
                  {' - '}
                  {timelineData?.summary.date_range.end
                    ? new Date(timelineData.summary.date_range.end).toLocaleDateString()
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Filter by Condition
                </label>
                <select
                  value={selectedConditionFilter}
                  onChange={(e) => setSelectedConditionFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="all">All Conditions</option>
                  {timelineData?.summary.conditions_tracked.map((condition: string) => (
                    <option key={condition} value={condition}>
                      {condition}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setView('timeline')}
                className={`px-4 py-2 rounded text-sm ${
                  view === 'timeline'
                    ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                Timeline
              </button>
              <button
                onClick={() => setView('chart')}
                className={`px-4 py-2 rounded text-sm ${
                  view === 'chart'
                    ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                Chart
              </button>
              <button
                onClick={() => setView('comparison')}
                className={`px-4 py-2 rounded text-sm ${
                  view === 'comparison'
                    ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                Comparison
              </button>
            </div>
          </div>
        </div>

        {/* Timeline View */}
        {view === 'timeline' && (
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-300 dark:bg-gray-600"></div>

            <div className="space-y-8">
              {filteredEntries?.map((entry: TimelineEntry, index: number) => (
                <div key={entry.id} className="relative pl-20">
                  {/* Timeline Dot */}
                  <div
                    className={`absolute left-6 w-5 h-5 rounded-full border-4 border-white dark:border-gray-900 ${
                      entry.overall_status === 'improved'
                        ? 'bg-green-500'
                        : entry.overall_status === 'worsened'
                        ? 'bg-red-500'
                        : entry.overall_status === 'stable'
                        ? 'bg-yellow-500'
                        : 'bg-blue-500'
                    }`}
                  ></div>

                  {/* Entry Card */}
                  <div
                    className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 ${
                      comparisonMode && comparisonEntries.includes(entry.id)
                        ? 'ring-2 ring-blue-500'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {new Date(entry.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </h3>
                          <span
                            className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusBadge(
                              entry.overall_status
                            )}`}
                          >
                            {entry.overall_status}
                          </span>
                        </div>
                        {entry.notes && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">{entry.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        {comparisonMode && (
                          <button
                            onClick={() => toggleComparisonEntry(entry.id)}
                            className={`px-3 py-1.5 rounded text-sm ${
                              comparisonEntries.includes(entry.id)
                                ? 'bg-blue-600 text-white'
                                : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {comparisonEntries.includes(entry.id) ? 'Selected' : 'Select'}
                          </button>
                        )}
                        <img
                          src={entry.image_url}
                          alt="Dental X-ray"
                          className="w-20 h-16 object-cover rounded cursor-pointer hover:ring-2 ring-blue-500"
                          onClick={() => setSelectedEntry(entry.id)}
                        />
                      </div>
                    </div>

                    {/* Conditions */}
                    <div className="space-y-3">
                      {entry.conditions.map((condition: ConditionRecord) => (
                        <div
                          key={condition.id}
                          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            {getTrendIcon(condition.trend)}
                            <div>
                              <h4 className="font-medium text-gray-900 dark:text-white">
                                {condition.name}
                              </h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {condition.location}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4">
                            <div className="text-right">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {condition.severity}
                              </p>
                              {condition.previous_severity && (
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  was: {condition.previous_severity}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {Math.round(condition.confidence * 100)}%
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {entry.dentist_review && (
                      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <div className="flex items-start space-x-2">
                          <CheckCircleIcon className="w-4 h-4 text-blue-600 mt-0.5" />
                          <div>
                            <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                              Dentist Review
                            </p>
                            <p className="text-sm text-blue-600 dark:text-blue-400">
                              {entry.dentist_review}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chart View */}
        {view === 'chart' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              Condition Severity Trends
            </h3>
            <div className="space-y-6">
              {timelineData?.summary.conditions_tracked.map((conditionName: string) => {
                const conditionEntries = filteredEntries
                  ?.map((entry: TimelineEntry) => ({
                    date: entry.date,
                    condition: entry.conditions.find((c: ConditionRecord) => c.name === conditionName),
                  }))
                  .filter((e) => e.condition);

                if (!conditionEntries || conditionEntries.length === 0) return null;

                return (
                  <div key={conditionName} className="border-b border-gray-200 dark:border-gray-700 pb-6">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-4">
                      {conditionName}
                    </h4>
                    <div className="relative h-32">
                      {/* Simple line chart representation */}
                      <div className="flex items-end justify-between h-full space-x-2">
                        {conditionEntries.map((entry, idx) => {
                          const severityMap = { Mild: 33, Moderate: 66, Severe: 100 };
                          const height =
                            severityMap[
                              entry.condition?.severity as keyof typeof severityMap
                            ] || 0;

                          return (
                            <div key={idx} className="flex-1 flex flex-col items-center">
                              <div
                                className="w-full bg-gradient-to-t from-blue-500 to-blue-300 rounded-t transition-all"
                                style={{ height: `${height}%` }}
                              ></div>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 text-center">
                                {new Date(entry.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                              <p className="text-xs font-medium text-gray-900 dark:text-white">
                                {entry.condition?.severity}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Comparison View */}
        {view === 'comparison' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            {comparisonEntries.length === 0 ? (
              <div className="text-center py-12">
                <ExclamationCircleIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">
                  Select up to 3 entries from the timeline to compare
                </p>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                  Comparing {comparisonEntries.length} Entries
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {comparisonEntries.map((entryId) => {
                    const entry = timelineData?.entries.find((e: TimelineEntry) => e.id === entryId);
                    if (!entry) return null;

                    return (
                      <div
                        key={entryId}
                        className="border-2 border-blue-500 rounded-lg p-4"
                      >
                        <div className="mb-4">
                          <h4 className="font-semibold text-gray-900 dark:text-white">
                            {new Date(entry.date).toLocaleDateString()}
                          </h4>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${getStatusBadge(
                              entry.overall_status
                            )}`}
                          >
                            {entry.overall_status}
                          </span>
                        </div>
                        <img
                          src={entry.image_url}
                          alt="Dental X-ray"
                          className="w-full h-32 object-cover rounded mb-4"
                        />
                        <div className="space-y-2">
                          {entry.conditions.map((condition: ConditionRecord) => (
                            <div
                              key={condition.id}
                              className="p-2 bg-gray-50 dark:bg-gray-700 rounded text-sm"
                            >
                              <p className="font-medium text-gray-900 dark:text-white">
                                {condition.name}
                              </p>
                              <p className="text-gray-600 dark:text-gray-400">
                                {condition.severity} - {Math.round(condition.confidence * 100)}%
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ConditionProgressionTimeline;
