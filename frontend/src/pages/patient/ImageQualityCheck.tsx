import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface QualityCheck {
  passed: boolean;
  score: number;
  issues: string[];
  warnings: string[];
  recommendations: string[];
}

const ImageQualityCheck: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const imageId = searchParams.get('imageId');
  
  const [image, setImage] = useState<any>(null);
  const [qualityCheck, setQualityCheck] = useState<QualityCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (imageId) {
      fetchImageDetails();
    }
  }, [imageId]);

  const fetchImageDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/images/${imageId}/`);
      setImage(response);
      
      // Mock quality check (in production, this would come from backend)
      performQualityCheck(response);
    } catch (error) {
      console.error('Error fetching image:', error);
      toast.error('Failed to load image details');
    } finally {
      setLoading(false);
    }
  };

  const performQualityCheck = (imageData: any) => {
    // Mock quality assessment (placeholder for AI service)
    const mockCheck: QualityCheck = {
      passed: imageData.quality_score ? imageData.quality_score > 0.7 : true,
      score: imageData.quality_score || 0.85,
      issues: [],
      warnings: [],
      recommendations: [],
    };

    if (mockCheck.score < 0.5) {
      mockCheck.issues.push('Image resolution is too low');
      mockCheck.issues.push('Poor lighting detected');
      mockCheck.recommendations.push('Retake image with better lighting');
      mockCheck.recommendations.push('Ensure camera is in focus');
    } else if (mockCheck.score < 0.7) {
      mockCheck.warnings.push('Image quality is acceptable but not optimal');
      mockCheck.recommendations.push('Consider retaking for better accuracy');
    } else {
      mockCheck.recommendations.push('Image quality is excellent for analysis');
    }

    setQualityCheck(mockCheck);
  };

  const handleProceed = async () => {
    if (!qualityCheck?.passed) {
      toast.error('Please fix image quality issues before proceeding');
      return;
    }

    setProcessing(true);
    try {
      // Update image status to processing
      await api.patch(`/images/${imageId}/`, { status: 'processing' });
      toast.success('Image submitted for AI analysis');
      navigate('/patient/reports');
    } catch (error) {
      toast.error('Failed to process image');
    } finally {
      setProcessing(false);
    }
  };

  const handleRetake = () => {
    navigate('/patient/upload');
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
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Image Quality Validation</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Checking image quality for optimal AI analysis
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/patient/dashboard')}>
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Image Preview */}
          <div className="lg:col-span-2">
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Uploaded Image
              </h2>
              {image && (
                <div className="space-y-4">
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                    <img
                      src={image.file || '/placeholder-xray.jpg'}
                      alt="Dental X-ray"
                      className="w-full h-auto rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Filename</p>
                      <p className="font-medium text-gray-900 dark:text-white">{image.filename}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Type</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {image.image_type?.toUpperCase() || 'X-RAY'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Resolution</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {image.width || 1920} × {image.height || 1080}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Size</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {((image.file_size || 0) / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Quality Assessment */}
          <div className="lg:col-span-1 space-y-6">
            {/* Overall Status */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Quality Assessment
              </h2>
              {qualityCheck && (
                <div className="space-y-4">
                  {/* Status Badge */}
                  <div className="flex items-center justify-center py-6">
                    {qualityCheck.passed ? (
                      <div className="text-center">
                        <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto mb-2" />
                        <Badge variant="success" size="lg">Quality Check Passed</Badge>
                      </div>
                    ) : (
                      <div className="text-center">
                        <XCircleIcon className="h-16 w-16 text-red-500 mx-auto mb-2" />
                        <Badge variant="error" size="lg">Quality Check Failed</Badge>
                      </div>
                    )}
                  </div>

                  {/* Quality Score */}
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Quality Score
                      </span>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">
                        {(qualityCheck.score * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all ${
                          qualityCheck.score >= 0.7
                            ? 'bg-green-500'
                            : qualityCheck.score >= 0.5
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${qualityCheck.score * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Issues */}
                  {qualityCheck.issues.length > 0 && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                      <div className="flex items-start">
                        <XCircleIcon className="h-5 w-5 text-red-500 mt-0.5 mr-2" />
                        <div>
                          <h3 className="font-medium text-red-900 dark:text-red-300 mb-2">
                            Issues Found
                          </h3>
                          <ul className="list-disc list-inside text-sm text-red-800 dark:text-red-400 space-y-1">
                            {qualityCheck.issues.map((issue, idx) => (
                              <li key={idx}>{issue}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Warnings */}
                  {qualityCheck.warnings.length > 0 && (
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                      <div className="flex items-start">
                        <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 mt-0.5 mr-2" />
                        <div>
                          <h3 className="font-medium text-yellow-900 dark:text-yellow-300 mb-2">
                            Warnings
                          </h3>
                          <ul className="list-disc list-inside text-sm text-yellow-800 dark:text-yellow-400 space-y-1">
                            {qualityCheck.warnings.map((warning, idx) => (
                              <li key={idx}>{warning}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {qualityCheck.recommendations.length > 0 && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <h3 className="font-medium text-blue-900 dark:text-blue-300 mb-2">
                        Recommendations
                      </h3>
                      <ul className="list-disc list-inside text-sm text-blue-800 dark:text-blue-400 space-y-1">
                        {qualityCheck.recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Action Buttons */}
            <Card>
              <div className="space-y-3">
                <Button
                  fullWidth
                  onClick={handleProceed}
                  disabled={!qualityCheck?.passed || processing}
                  loading={processing}
                >
                  Proceed to Analysis
                  <ArrowRightIcon className="h-5 w-5 ml-2" />
                </Button>
                <Button
                  fullWidth
                  variant="outline"
                  onClick={handleRetake}
                  disabled={processing}
                >
                  <ArrowLeftIcon className="h-5 w-5 mr-2" />
                  Retake Image
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ImageQualityCheck;
