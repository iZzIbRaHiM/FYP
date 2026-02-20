/**
 * Mockup M14 - Confidence Score Visualization Screen
 * Displays overall and per-finding confidence scores with interpretations
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import { generateMockConfidenceData } from '../../utils/mockData';

// Types
interface ConfidenceData {
  overall_confidence: number;
  findings: {
    id: string;
    condition: string;
    confidence: number;
    level: 'high' | 'medium' | 'low';
    requires_review: boolean;
    factors: string[];
  }[];
  interpretation: string;
  historical_comparison?: {
    previous_average: number;
    trend: 'improving' | 'stable' | 'declining';
  };
}

const ConfidenceScoreVisualization: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Fetch confidence data
  const { data: confidenceData, isLoading } = useQuery({
    queryKey: ['confidence', id],
    queryFn: async () => {
      try {
        const response = await api.get(`/diagnoses/${id}/confidence/`);
        return response;
      } catch (error) {
        console.log('Using mock data for confidence score visualization');
        return generateMockConfidenceData(id || '1');
      }
    },
    initialData: generateMockConfidenceData(id || '1'),
  });

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600 bg-green-100 border-green-300';
    if (confidence >= 60) return 'text-yellow-600 bg-yellow-100 border-yellow-300';
    return 'text-red-600 bg-red-100 border-red-300';
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 80) return <CheckCircleIcon className="h-6 w-6 text-green-600" />;
    if (confidence >= 60) return <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />;
    return <XCircleIcon className="h-6 w-6 text-red-600" />;
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 80) return 'High Confidence';
    if (confidence >= 60) return 'Medium Confidence';
    return 'Low Confidence';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return '↗️';
      case 'declining':
        return '↘️';
      default:
        return '→';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Calculate distribution
  const distribution = {
    high: confidenceData?.findings.filter((f: any) => f.level === 'high').length || 0,
    medium: confidenceData?.findings.filter((f: any) => f.level === 'medium').length || 0,
    low: confidenceData?.findings.filter((f: any) => f.level === 'low').length || 0,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Confidence Score Analysis
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Detailed confidence scores and reliability metrics for AI diagnostic findings
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
        >
          ← Back
        </button>
      </div>

      {/* Overall Confidence */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-lg p-8 mb-8 text-white">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h2 className="text-xl font-semibold mb-2">Overall Diagnostic Confidence</h2>
            <p className="text-blue-100 mb-4">
              Weighted average of all individual finding confidences
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-bold">{confidenceData?.overall_confidence}%</span>
              <span className="text-2xl font-medium text-blue-100">
                {getConfidenceLabel(confidenceData?.overall_confidence || 0)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <ChartBarIcon className="h-24 w-24 opacity-20" />
          </div>
        </div>
      </div>

      {/* Interpretation */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-6 mb-8">
        <div className="flex items-start gap-3">
          <InformationCircleIcon className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              What This Means
            </h3>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {confidenceData?.interpretation}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Individual Finding Scores */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Per-Finding Confidence Scores
          </h2>

          {confidenceData?.findings.map((finding: any) => (
            <div
              key={finding.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    {finding.condition}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getConfidenceColor(finding.confidence)}`}>
                      {finding.level.toUpperCase()}
                    </span>
                    {finding.requires_review && (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-300 flex items-center gap-1">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        Requires Dentist Review
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getConfidenceIcon(finding.confidence)}
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">
                    {finding.confidence}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${
                      finding.confidence >= 80 ? 'bg-green-500' :
                      finding.confidence >= 60 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${finding.confidence}%` }}
                  ></div>
                </div>
              </div>

              {/* Factors */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Factors Affecting Confidence:
                </h4>
                <ul className="space-y-1">
                  {finding.factors.map((factor: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Confidence Classification */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Confidence Levels
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircleIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">High (&gt;80%)</div>
                  <div className="text-xs text-gray-500">Strong AI certainty</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">Medium (60-80%)</div>
                  <div className="text-xs text-gray-500">Good confidence</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircleIcon className="h-6 w-6 text-red-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">Low (&lt;60%)</div>
                  <div className="text-xs text-gray-500">Requires review</div>
                </div>
              </div>
            </div>
          </div>

          {/* Distribution Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Confidence Distribution
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400">High</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{distribution.high}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${(distribution.high / confidenceData?.findings.length) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Medium</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{distribution.medium}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-yellow-500 h-2 rounded-full"
                    style={{ width: `${(distribution.medium / confidenceData?.findings.length) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Low</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{distribution.low}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{ width: `${(distribution.low / confidenceData?.findings.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Historical Comparison */}
          {confidenceData?.historical_comparison && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Historical Comparison
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Previous Average</span>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    {confidenceData.historical_comparison.previous_average}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Current Average</span>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    {confidenceData.overall_confidence}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Trend</span>
                  <span className={`text-sm font-medium ${
                    confidenceData.historical_comparison.trend === 'improving' ? 'text-green-600' :
                    confidenceData.historical_comparison.trend === 'declining' ? 'text-red-600' :
                    'text-gray-600'
                  }`}>
                    {getTrendIcon(confidenceData.historical_comparison.trend)} {confidenceData.historical_comparison.trend}
                  </span>
                </div>
              </div>
              <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                Comparison shows whether diagnostic certainty is improving over time
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfidenceScoreVisualization;
