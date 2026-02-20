/**
 * Mockup M8 - AI Diagnostic Results Screen
 * Complete diagnostic results with segmentation, measurements, and detailed findings
 * 
 * Functional Requirements (FR8.1 - FR8.9):
 * - FR8.1: Diagnostic Results Summary with confidence scores
 * - FR8.2: Disease Segmentation Overlay with colored regions
 * - FR8.3: Detailed Findings List (condition, tooth, severity, confidence)
 * - FR8.4: Bone Loss Measurement (mm precision)
 * - FR8.5: Fracture Detection and Classification
 * - FR8.6: Missing Teeth Identification with implant analysis
 * - FR8.7: Zoom and Pan Controls (100%-500%)
 * - FR8.8: Export Results Button
 * - FR8.9: Auto-save to Patient Record
 */

import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import {
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  ArrowsPointingOutIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';

const AIDiagnosticResults: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedFinding, setSelectedFinding] = useState<string | null>(null);

  // Mock data for demonstration (addresses FR8.1, FR8.3, FR8.4, FR8.5, FR8.6)
  const diagnosticSummary = {
    overall_confidence: 92,
    conditions_detected: 5,
    analyzed_at: new Date().toISOString(),
    image_quality: 95,
  };

  // FR8.3: Detailed Findings List
  const findings = [
    {
      id: 'f1',
      condition: 'Periodontal Disease',
      tooth_number: '#18, #19, #30, #31',
      severity: 'Moderate',
      confidence: 94,
      color: '#ef4444', // Red
      description: 'Bone loss detected around posterior mandibular molars',
      measurement: '3.2mm bone loss', // FR8.4
    },
    {
      id: 'f2',
      condition: 'Dental Caries (Cavity)',
      tooth_number: '#14',
      severity: 'Mild',
      confidence: 89,
      color: '#f59e0b', // Orange
      description: 'Interproximal cavity on distal surface',
      measurement: '2.5mm depth',
    },
    {
      id: 'f3',
      condition: 'Tooth Fracture',
      tooth_number: '#8',
      severity: 'Severe',
      confidence: 91,
      color: '#8b5cf6', // Purple
      description: 'Vertical root fracture detected', // FR8.5
      measurement: 'Extends 4.8mm from crown to root',
      fracture_type: 'Vertical Root Fracture', // FR8.5
      location: 'Mesial-Distal orientation',
    },
    {
      id: 'f4',
      condition: 'Missing Teeth',
      tooth_number: '#3, #5',
      severity: 'N/A',
      confidence: 98,
      color: '#06b6d4', // Cyan
      description: 'Edentulous spaces identified', // FR8.6
      measurement: 'Adequate bone density for implants',
      bone_quality: 'Type II (dense cortical bone)', // FR8.6
      implant_feasibility: 'Excellent candidate',
    },
    {
      id: 'f5',
      condition: 'Periapical Abscess',
      tooth_number: '#30',
      severity: 'Critical',
      confidence: 96,
      color: '#dc2626', // Dark red
      description: 'Radiolucent area at root apex indicating infection',
      measurement: '5.1mm radiolucent zone',
    },
  ];

  // FR8.7: Zoom Controls
  const handleZoomIn = () => {
    if (zoom < 500) setZoom(prev => Math.min(prev + 25, 500));
  };

  const handleZoomOut = () => {
    if (zoom > 100) setZoom(prev => Math.max(prev - 25, 100));
  };

  const handleResetZoom = () => {
    setZoom(100);
    setPan({ x: 0, y: 0 });
  };

  // FR8.8: Export Results
  const handleExport = () => {
    navigate('/patient/report-export');
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'severe':
        return <XCircleIcon className="h-5 w-5 text-red-600" />;
      case 'moderate':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />;
      case 'mild':
        return <CheckCircleIcon className="h-5 w-5 text-green-600" />;
      default:
        return <CheckCircleIcon className="h-5 w-5 text-gray-400" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'severe':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'mild':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <DashboardLayout role="patient">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                AI Diagnostic Results
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Comprehensive analysis with segmentation and measurements
              </p>
            </div>
            {/* FR8.8: Export Results Button */}
            <button
              onClick={handleExport}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
            >
              <ArrowDownTrayIcon className="h-5 w-5" />
              Export Results
            </button>
          </div>
        </div>

        {/* FR8.1: Diagnostic Results Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Overall Confidence</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {diagnosticSummary.overall_confidence}%
            </div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200">
            <div className="text-sm text-blue-700 dark:text-blue-400 mb-1">Conditions Detected</div>
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-300">
              {diagnosticSummary.conditions_detected}
            </div>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200">
            <div className="text-sm text-green-700 dark:text-green-400 mb-1">Image Quality</div>
            <div className="text-2xl font-bold text-green-900 dark:text-green-300">
              {diagnosticSummary.image_quality}%
            </div>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200">
            <div className="text-sm text-purple-700 dark:text-purple-400 mb-1">Status</div>
            <div className="text-lg font-bold text-purple-900 dark:text-purple-300">
              Analysis Complete
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel - FR8.2: Disease Segmentation Overlay */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Segmentation Overlay
                </h2>
                {/* FR8.7: Zoom and Pan Controls */}
                <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                  <button
                    onClick={handleZoomOut}
                    disabled={zoom <= 100}
                    className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded transition-colors disabled:opacity-50"
                  >
                    <MagnifyingGlassMinusIcon className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                  </button>
                  <span className="px-3 text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[60px] text-center">
                    {zoom}%
                  </span>
                  <button
                    onClick={handleZoomIn}
                    disabled={zoom >= 500}
                    className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded transition-colors disabled:opacity-50"
                  >
                    <MagnifyingGlassPlusIcon className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                  </button>
                  <button
                    onClick={handleResetZoom}
                    className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded transition-colors"
                  >
                    <ArrowPathIcon className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                  </button>
                  <button className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded transition-colors">
                    <ArrowsPointingOutIcon className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                  </button>
                </div>
              </div>

              {/* Image with Segmentation Overlay */}
              <div className="relative bg-gray-900 rounded-lg overflow-hidden" style={{ height: '500px' }}>
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    transform: `scale(${zoom / 100}) translate(${pan.x}px, ${pan.y}px)`,
                    transition: 'transform 0.2s ease-out',
                  }}
                >
                  {/* Placeholder X-ray image */}
                  <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <svg className="w-24 h-24 mx-auto mb-4 opacity-30" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
                        <path fillRule="evenodd" d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" clipRule="evenodd" />
                      </svg>
                      <p className="text-lg">Dental X-Ray with AI Segmentation</p>
                      <p className="text-sm mt-2">Zoom: {zoom}% | Range: 100% - 500%</p>
                    </div>
                  </div>
                  
                  {/* Segmentation Overlay Regions (FR8.2) */}
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Periodontal Disease - Red regions */}
                    <div className="absolute top-[30%] left-[15%] w-20 h-16 bg-red-500 opacity-40 rounded-full blur-sm"></div>
                    <div className="absolute top-[30%] right-[15%] w-20 h-16 bg-red-500 opacity-40 rounded-full blur-sm"></div>
                    
                    {/* Cavity - Orange region */}
                    <div className="absolute top-[25%] left-[45%] w-12 h-12 bg-orange-500 opacity-40 rounded-full blur-sm"></div>
                    
                    {/* Fracture - Purple region */}
                    <div className="absolute top-[20%] left-[50%] w-2 h-24 bg-purple-500 opacity-50 blur-[1px]"></div>
                    
                    {/* Missing teeth - Cyan boxes */}
                    <div className="absolute top-[15%] left-[25%] w-10 h-14 border-4 border-cyan-400 opacity-60"></div>
                    <div className="absolute top-[15%] left-[40%] w-10 h-14 border-4 border-cyan-400 opacity-60"></div>
                    
                    {/* Abscess - Dark red region */}
                    <div className="absolute bottom-[25%] right-[20%] w-16 h-16 bg-red-700 opacity-40 rounded-full blur-sm"></div>
                  </div>
                </div>
              </div>

              {/* Zoom Range Indicator */}
              <div className="mt-4 text-xs text-gray-500 dark:text-gray-400 text-center">
                Zoom range: 100% - 500% | Click and drag to pan
              </div>
            </div>

            {/* FR8.2: Segmentation Legend */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Segmentation Color Legend
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {findings.map((finding) => (
                  <button
                    key={finding.id}
                    onClick={() => setSelectedFinding(finding.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg border-2 transition-all ${
                      selectedFinding === finding.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-transparent hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: finding.color }}
                    ></div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {finding.condition}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel - FR8.3: Findings List */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Detailed Findings
              </h2>
              
              <div className="space-y-4 max-h-[800px] overflow-y-auto">
                {findings.map((finding, index) => (
                  <div
                    key={finding.id}
                    onClick={() => setSelectedFinding(finding.id)}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      selectedFinding === finding.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/10'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {/* Finding Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: finding.color }}
                        ></div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {finding.condition}
                        </h3>
                      </div>
                      <span className="text-xs font-medium text-gray-500">#{index + 1}</span>
                    </div>

                    {/* Tooth Number */}
                    <div className="mb-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Tooth: </span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {finding.tooth_number}
                      </span>
                    </div>

                    {/* Severity */}
                    <div className="mb-2 flex items-center gap-2">
                      {getSeverityIcon(finding.severity)}
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium border ${getSeverityColor(finding.severity)}`}
                      >
                        {finding.severity}
                      </span>
                    </div>

                    {/* Confidence Score */}
                    <div className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">Confidence</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {finding.confidence}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${finding.confidence}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                      {finding.description}
                    </p>

                    {/* FR8.4: Measurements */}
                    <div className="bg-gray-50 dark:bg-gray-700 rounded p-2 text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Measurement: </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {finding.measurement}
                      </span>
                    </div>

                    {/* FR8.5: Fracture Details */}
                    {finding.fracture_type && (
                      <div className="mt-2 bg-purple-50 dark:bg-purple-900/20 rounded p-2 text-sm border border-purple-200">
                        <div className="font-medium text-purple-900 dark:text-purple-300 mb-1">
                          Fracture Classification:
                        </div>
                        <div className="text-purple-800 dark:text-purple-400">
                          Type: {finding.fracture_type}
                        </div>
                        <div className="text-purple-800 dark:text-purple-400">
                          Location: {finding.location}
                        </div>
                      </div>
                    )}

                    {/* FR8.6: Implant Analysis */}
                    {finding.bone_quality && (
                      <div className="mt-2 bg-cyan-50 dark:bg-cyan-900/20 rounded p-2 text-sm border border-cyan-200">
                        <div className="font-medium text-cyan-900 dark:text-cyan-300 mb-1">
                          Implant Site Analysis:
                        </div>
                        <div className="text-cyan-800 dark:text-cyan-400">
                          Bone Quality: {finding.bone_quality}
                        </div>
                        <div className="text-cyan-800 dark:text-cyan-400">
                          Feasibility: {finding.implant_feasibility}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* FR8.9: Auto-save Status */}
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-green-800 dark:text-green-300">
                <CheckCircleIcon className="h-5 w-5" />
                <span className="text-sm font-medium">
                  Results automatically saved to patient record
                </span>
              </div>
              <p className="text-xs text-green-700 dark:text-green-400 mt-1 ml-7">
                Timestamp: {new Date().toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AIDiagnosticResults;
