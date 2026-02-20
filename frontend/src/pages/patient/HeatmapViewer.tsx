import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  ArrowLeftIcon,
  EyeIcon,
  DocumentArrowDownIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import toast from 'react-hot-toast';

const HeatmapViewer: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [diagnosis, setDiagnosis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [overlayType, setOverlayType] = useState<'heatmap' | 'segmentation' | 'none'>('heatmap');
  const [opacity, setOpacity] = useState(0.6);

  useEffect(() => {
    if (id) {
      fetchDiagnosis();
    }
  }, [id]);

  const fetchDiagnosis = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/diagnoses/${id}/`);
      setDiagnosis(response);
    } catch (error) {
      console.error('Error fetching diagnosis:', error);
      toast.error('Failed to load diagnosis');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              AI Heatmap Visualization
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Interactive visual explanation of AI analysis
            </p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeftIcon className="h-5 w-5 mr-2" />
              Back
            </Button>
            <Button variant="outline">
              <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Viewer */}
          <div className="lg:col-span-2">
            <Card>
              <div className="space-y-4">
                {/* Controls */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant={overlayType === 'none' ? 'primary' : 'outline'}
                      onClick={() => setOverlayType('none')}
                    >
                      Original
                    </Button>
                    <Button
                      size="sm"
                      variant={overlayType === 'heatmap' ? 'primary' : 'outline'}
                      onClick={() => setOverlayType('heatmap')}
                    >
                      Heatmap
                    </Button>
                    <Button
                      size="sm"
                      variant={overlayType === 'segmentation' ? 'primary' : 'outline'}
                      onClick={() => setOverlayType('segmentation')}
                    >
                      Segmentation
                    </Button>
                  </div>
                  
                  {overlayType !== 'none' && (
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Opacity:</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={opacity * 100}
                        onChange={(e) => setOpacity(parseInt(e.target.value) / 100)}
                        className="w-32"
                      />
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {(opacity * 100).toFixed(0)}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Image Viewer */}
                <div className="relative bg-gray-900 rounded-lg overflow-hidden">
                  <img
                    src={diagnosis?.image?.file || '/placeholder-xray.jpg'}
                    alt="Dental X-ray"
                    className="w-full h-auto"
                  />
                  
                  {/* Heatmap Overlay */}
                  {overlayType === 'heatmap' && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{ opacity }}
                    >
                      {/* Mock heatmap - in production, this would be actual heatmap image */}
                      <div className="absolute inset-0 bg-gradient-radial from-red-500/70 via-yellow-500/50 to-transparent"></div>
                    </div>
                  )}

                  {/* Segmentation Overlay */}
                  {overlayType === 'segmentation' && (
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      style={{ opacity }}
                    >
                      {/* Mock segmentation paths - in production, these would come from backend */}
                      <path
                        d="M 100 150 Q 150 100, 200 150 T 300 150"
                        stroke="red"
                        strokeWidth="3"
                        fill="rgba(255, 0, 0, 0.2)"
                      />
                      <circle cx="250" cy="200" r="30" fill="rgba(255, 255, 0, 0.3)" stroke="yellow" strokeWidth="2" />
                    </svg>
                  )}
                </div>

                {/* Legend */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-red-500 rounded"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">High Risk</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-orange-500 rounded"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Moderate Risk</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-yellow-500 rounded"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Low Risk</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-green-500 rounded"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Normal</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Details Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Analysis Summary */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Analysis Summary
              </h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Diagnosis</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {diagnosis?.diagnosis_result || 'Dental Caries Detected'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Confidence</p>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-primary-500 h-2 rounded-full"
                        style={{ width: `${(diagnosis?.confidence_score || 0.85) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {((diagnosis?.confidence_score || 0.85) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Severity</p>
                  <Badge variant={
                    diagnosis?.severity === 'SEVERE' ? 'error' :
                    diagnosis?.severity === 'MODERATE' ? 'warning' :
                    'success'
                  }>
                    {diagnosis?.severity || 'MILD'}
                  </Badge>
                </div>
              </div>
            </Card>

            {/* Key Findings */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Key Findings
              </h2>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start">
                  <span className="text-red-500 mr-2">●</span>
                  <span className="text-gray-700 dark:text-gray-300">
                    Caries detected in upper molar region
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="text-yellow-500 mr-2">●</span>
                  <span className="text-gray-700 dark:text-gray-300">
                    Mild bone loss observed
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2">●</span>
                  <span className="text-gray-700 dark:text-gray-300">
                    Overall dental health is good
                  </span>
                </li>
              </ul>
            </Card>

            {/* Actions */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Next Steps
              </h2>
              <div className="space-y-3">
                <Button fullWidth variant="outline">
                  <EyeIcon className="h-5 w-5 mr-2" />
                  View Full Report
                </Button>
                <Button fullWidth variant="outline">
                  <ChatBubbleLeftRightIcon className="h-5 w-5 mr-2" />
                  Consult Dentist
                </Button>
              </div>
            </Card>

            {/* Information */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 dark:text-blue-300 mb-2">
                About This Visualization
              </h3>
              <p className="text-sm text-blue-800 dark:text-blue-400">
                The heatmap shows areas where the AI detected potential dental issues. 
                Warmer colors (red/orange) indicate higher confidence in abnormality detection.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default HeatmapViewer;
