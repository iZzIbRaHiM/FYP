/**
 * M21 - PDF Export Dialog Component
 * Modal dialog for customizing and exporting diagnostic reports as PDF
 */

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  XMarkIcon,
  DocumentArrowDownIcon,
  CheckIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';

interface PDFExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: {
    diagnosisId: string;
    patientName: string;
    reportTitle: string;
  };
}

interface ExportOptions {
  includeImages: boolean;
  includeHeatmaps: boolean;
  includeAIAnalysis: boolean;
  includeRecommendations: boolean;
  includeDentistNotes: boolean;
  includePatientHistory: boolean;
  pageOrientation: 'portrait' | 'landscape';
  colorScheme: 'color' | 'grayscale';
  imageQuality: 'high' | 'medium' | 'low';
  watermark: boolean;
}

const PDFExportDialog: React.FC<PDFExportDialogProps> = ({ isOpen, onClose, reportData }) => {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    includeImages: true,
    includeHeatmaps: true,
    includeAIAnalysis: true,
    includeRecommendations: true,
    includeDentistNotes: true,
    includePatientHistory: false,
    pageOrientation: 'portrait',
    colorScheme: 'color',
    imageQuality: 'high',
    watermark: true,
  });

  const [exportFormat, setExportFormat] = useState<'pdf' | 'docx'>('pdf');

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (options: ExportOptions) => {
      const response = await api.post(
        `/reports/${reportData.diagnosisId}/export/`,
        {
          format: exportFormat,
          ...options,
        },
        { responseType: 'blob' }
      );
      return response;
    },
    onSuccess: (data: any) => {
      // Create download link
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportData.reportTitle}.${exportFormat}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Report exported successfully as ${exportFormat.toUpperCase()}!`);
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to export report');
    },
  });

  const handleExport = () => {
    exportMutation.mutate(exportOptions);
  };

  const toggleOption = (key: keyof ExportOptions) => {
    setExportOptions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      ></div>

      {/* Dialog */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <DocumentArrowDownIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Export Diagnostic Report
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {reportData.patientName} - {reportData.reportTitle}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* FR21.1: Export Format Selection */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <DocumentArrowDownIcon className="w-5 h-5 text-blue-500" />
                Export Format
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setExportFormat('pdf')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    exportFormat === 'pdf'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-left">
                      <div className="font-semibold text-gray-900 dark:text-white">PDF Document</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Universal format, read-only
                      </div>
                    </div>
                    {exportFormat === 'pdf' && (
                      <CheckIcon className="w-5 h-5 text-blue-500" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => setExportFormat('docx')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    exportFormat === 'docx'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-left">
                      <div className="font-semibold text-gray-900 dark:text-white">Word Document</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Editable format
                      </div>
                    </div>
                    {exportFormat === 'docx' && (
                      <CheckIcon className="w-5 h-5 text-blue-500" />
                    )}
                  </div>
                </button>
              </div>
            </div>

            {/* FR21.2: Content Selection Checkboxes */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <CheckIcon className="w-5 h-5 text-green-500" />
                Include in Report
              </h3>
              <div className="space-y-3">
                {[
                  { key: 'includeImages' as const, label: 'Original X-ray Images', description: 'Include all uploaded dental images' },
                  { key: 'includeHeatmaps' as const, label: 'AI Heatmap Visualizations', description: 'Show areas of interest highlighted by AI' },
                  { key: 'includeAIAnalysis' as const, label: 'AI Analysis & Confidence Scores', description: 'Detailed AI diagnostic results' },
                  { key: 'includeRecommendations' as const, label: 'Treatment Recommendations', description: 'Suggested treatment plans' },
                  { key: 'includeDentistNotes' as const, label: 'Dentist Notes & Comments', description: 'Professional observations and notes' },
                  { key: 'includePatientHistory' as const, label: 'Patient Medical History', description: 'Previous conditions and treatments' },
                ].map((option) => (
                  <label
                    key={option.key}
                    className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={exportOptions[option.key]}
                      onChange={() => toggleOption(option.key)}
                      className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {option.label}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {option.description}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* FR21.3: Page Layout Options */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Cog6ToothIcon className="w-5 h-5 text-purple-500" />
                Page Layout
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Orientation
                  </label>
                  <select
                    value={exportOptions.pageOrientation}
                    onChange={(e) =>
                      setExportOptions((prev) => ({
                        ...prev,
                        pageOrientation: e.target.value as 'portrait' | 'landscape',
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Color Scheme
                  </label>
                  <select
                    value={exportOptions.colorScheme}
                    onChange={(e) =>
                      setExportOptions((prev) => ({
                        ...prev,
                        colorScheme: e.target.value as 'color' | 'grayscale',
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="color">Color</option>
                    <option value="grayscale">Grayscale</option>
                  </select>
                </div>
              </div>
            </div>

            {/* FR21.4: Image Quality Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Image Quality
              </label>
              <div className="grid grid-cols-3 gap-3">
                {(['high', 'medium', 'low'] as const).map((quality) => (
                  <button
                    key={quality}
                    onClick={() =>
                      setExportOptions((prev) => ({ ...prev, imageQuality: quality }))
                    }
                    className={`p-3 rounded-lg border-2 transition-all ${
                      exportOptions.imageQuality === quality
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-700'
                    }`}
                  >
                    <div className="font-medium text-gray-900 dark:text-white capitalize">
                      {quality}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {quality === 'high' && 'Best quality, larger file'}
                      {quality === 'medium' && 'Balanced quality & size'}
                      {quality === 'low' && 'Smaller file size'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* FR21.5: Watermark Option */}
            <div>
              <label className="flex items-start gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={exportOptions.watermark}
                  onChange={() => toggleOption('watermark')}
                  className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900 dark:text-white">
                    Add "BITE AI" Watermark
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Include a subtle watermark on each page for authenticity verification
                  </div>
                </div>
              </label>
            </div>

            {/* File Size Estimate */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-blue-900 dark:text-blue-200">
                    Estimated File Size
                  </div>
                  <div className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                    Based on selected options
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {exportOptions.imageQuality === 'high' ? '8-12' : exportOptions.imageQuality === 'medium' ? '4-6' : '2-3'} MB
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-750 border-t border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={exportMutation.isPending}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <DocumentArrowDownIcon className="w-5 h-5" />
              {exportMutation.isPending ? 'Exporting...' : `Export as ${exportFormat.toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PDFExportDialog;
