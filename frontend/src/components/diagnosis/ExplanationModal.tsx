/**
 * Mockup M13 - Explanation Modal/Panel
 * Natural language explanations of AI findings with patient/professional views
 */

import React, { useState } from 'react';
import {
  XMarkIcon,
  AcademicCapIcon,
  UserIcon,
  LinkIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

// Types
interface Finding {
  id: string;
  condition: string;
  severity: string;
  confidence: number;
  location: string;
  patientExplanation: string;
  professionalExplanation: string;
  evidence: {
    image_url: string;
    annotations: string[];
  };
  severityExplanation: {
    level: string;
    implications: string;
    untreatedConsequences: string;
  };
  recommendedActions: string[];
  references: {
    title: string;
    url: string;
  }[];
}

interface ExplanationModalProps {
  finding: Finding;
  isOpen: boolean;
  onClose: () => void;
}

const ExplanationModal: React.FC<ExplanationModalProps> = ({ finding, isOpen, onClose }) => {
  const [viewMode, setViewMode] = useState<'patient' | 'professional'>('patient');

  if (!isOpen) return null;

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'severe':
        return 'text-red-600 bg-red-100 border-red-300';
      case 'moderate':
        return 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'mild':
      case 'minor':
        return 'text-green-600 bg-green-100 border-green-300';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-300';
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 p-6 flex items-center justify-between">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {finding.condition}
                </h2>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getSeverityColor(finding.severity)}`}>
                    {finding.severity}
                  </span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Location: {finding.location}
                  </span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Confidence: {finding.confidence}%
                  </span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <XMarkIcon className="h-6 w-6 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* View Mode Toggle */}
              <div className="flex items-center justify-center">
                <div className="inline-flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('patient')}
                    className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                      viewMode === 'patient'
                        ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <UserIcon className="h-5 w-5" />
                    Patient View
                  </button>
                  <button
                    onClick={() => setViewMode('professional')}
                    className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                      viewMode === 'professional'
                        ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <AcademicCapIcon className="h-5 w-5" />
                    Professional View
                  </button>
                </div>
              </div>

              {/* Explanation Text */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  {viewMode === 'patient' ? 'What This Means' : 'Clinical Assessment'}
                </h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  {viewMode === 'patient' ? finding.patientExplanation : finding.professionalExplanation}
                </p>
              </div>

              {/* Supporting Evidence */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Supporting Evidence
                </h3>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Evidence Image */}
                    <div>
                      <img
                        src={finding.evidence.image_url}
                        alt="Evidence"
                        className="w-full rounded-lg border-2 border-gray-300"
                      />
                    </div>
                    {/* Annotations */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        AI Detected Features:
                      </h4>
                      <ul className="space-y-2">
                        {finding.evidence.annotations.map((annotation, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                            <span>{annotation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Severity Explanation */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Severity & Clinical Significance
                </h3>
                <div className="space-y-3">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Current Level: <span className={`${getSeverityColor(finding.severity)} px-2 py-1 rounded`}>
                        {finding.severityExplanation.level}
                      </span>
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {finding.severityExplanation.implications}
                    </p>
                  </div>

                  {finding.severityExplanation.untreatedConsequences && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-sm font-medium text-yellow-900 dark:text-yellow-300 mb-1">
                            If Left Untreated:
                          </h4>
                          <p className="text-sm text-yellow-800 dark:text-yellow-400">
                            {finding.severityExplanation.untreatedConsequences}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Recommended Actions */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Recommended Next Steps
                </h3>
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 rounded-lg p-4">
                  <ul className="space-y-2">
                    {finding.recommendedActions.map((action, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
                        <span className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{action}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-gray-600 dark:text-gray-400 italic">
                    Note: These are suggestions for your dentist's consideration, not prescriptive medical advice.
                  </p>
                </div>
              </div>

              {/* Educational Resources */}
              {finding.references && finding.references.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Learn More
                  </h3>
                  <div className="space-y-2">
                    {finding.references.map((ref, idx) => (
                      <a
                        key={idx}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
                      >
                        <LinkIcon className="h-5 w-5 text-blue-600" />
                        <span className="text-sm text-blue-600 hover:text-blue-700">
                          {ref.title}
                        </span>
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Links direct to reputable dental health information sources
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 p-6">
              <button
                onClick={onClose}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Close and Return to Diagnosis
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ExplanationModal;
