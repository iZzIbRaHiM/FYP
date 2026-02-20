/**
 * Mockup M4 - Image Quality Validation Screen
 * Displays validation status and quality scores for uploaded images
 */

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';

// Types
interface ValidationImage {
  id: string;
  filename: string;
  file: string;
  image_type: string;
  status: 'processing' | 'passed' | 'failed';
  quality_score: number;
  validation_issues: string[];
  metadata: {
    quality_issues?: string[];
    failure_reasons?: string[];
    highlighted_areas?: any[];
  };
  created_at: string;
  can_override?: boolean;
}

const ImageQualityValidation: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showOverrideConfirm, setShowOverrideConfirm] = useState(false);

  // Fetch images for validation
  const { data: images = [], isLoading } = useQuery({
    queryKey: ['validation-images'],
    queryFn: async () => {
      const response = await api.get('/images/');
      // Mock validation data - in production this would come from backend
      return (Array.isArray(response) ? response : response.results || []).map((img: any) => ({
        id: img.id,
        filename: img.filename,
        file: img.file,
        image_type: img.image_type,
        status: img.status === 'processing' ? 'processing' : 
                img.quality_score >= 0.6 ? 'passed' : 'failed',
        quality_score: (img.quality_score || 0.5) * 100,
        validation_issues: img.metadata?.quality_issues || [],
        metadata: img.metadata || {},
        created_at: img.created_at,
        can_override: true,
      }));
    },
  });

  // Re-upload mutation
  const reuploadMutation = useMutation({
    mutationFn: async (imageId: string) => {
      // In production, this would trigger file upload dialog
      toast('Re-upload functionality would be triggered here', { icon: 'ℹ️' });
      return imageId;
    },
    onSuccess: () => {
      toast.success('Image marked for re-upload');
      queryClient.invalidateQueries({ queryKey: ['validation-images'] });
    },
  });

  // Override validation mutation
  const overrideMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await api.post(`/images/${imageId}/override-validation/`, {
        override_reason: 'Dentist override - image acceptable for diagnosis',
      });
      return response;
    },
    onSuccess: () => {
      toast.success('Validation overridden - image flagged for human review');
      setShowOverrideConfirm(false);
      queryClient.invalidateQueries({ queryKey: ['validation-images'] });
    },
    onError: () => {
      toast.error('Failed to override validation');
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return <CheckCircleIcon className="h-6 w-6 text-green-600" />;
      case 'failed':
        return <XCircleIcon className="h-6 w-6 text-red-600" />;
      case 'processing':
        return <ClockIcon className="h-6 w-6 text-yellow-600 animate-pulse" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getFailureReasons = (image: ValidationImage) => {
    const reasons = [];
    if (image.quality_score < 40) reasons.push('Image too blurry');
    if (image.quality_score < 50) reasons.push('Insufficient lighting / too dark');
    if (image.metadata?.quality_issues?.includes('orientation')) reasons.push('Incorrect orientation');
    if (image.metadata?.quality_issues?.includes('format')) reasons.push('Unsupported format detected');
    return reasons.length > 0 ? reasons : ['Quality below acceptable threshold'];
  };

  const selectedImg = images.find((img: ValidationImage) => img.id === selectedImage);
  const hasPassedImages = images.some((img: ValidationImage) => img.status === 'passed');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Image Quality Validation
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review validation results for uploaded images. Images must pass quality checks before diagnosis.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Total Images</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{images.length}</div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200">
          <div className="text-sm text-green-700 dark:text-green-400 mb-1">Passed</div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-300">
            {images.filter((img: ValidationImage) => img.status === 'passed').length}
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200">
          <div className="text-sm text-red-700 dark:text-red-400 mb-1">Failed</div>
          <div className="text-2xl font-bold text-red-900 dark:text-red-300">
            {images.filter((img: ValidationImage) => img.status === 'failed').length}
          </div>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200">
          <div className="text-sm text-yellow-700 dark:text-yellow-400 mb-1">Processing</div>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">
            {images.filter((img: ValidationImage) => img.status === 'processing').length}
          </div>
        </div>
      </div>

      {/* Images Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Images List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Validation Results
          </h2>
          {images.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-12 text-center border border-gray-200">
              <ExclamationTriangleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No images uploaded for validation</p>
            </div>
          ) : (
            images.map((image: ValidationImage) => (
              <div
                key={image.id}
                onClick={() => setSelectedImage(image.id)}
                className={`bg-white dark:bg-gray-800 rounded-lg p-4 border-2 cursor-pointer transition-all ${
                  selectedImage === image.id
                    ? 'border-blue-500 shadow-lg'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Image Thumbnail */}
                  <div className="flex-shrink-0">
                    <img
                      src={image.file || '/placeholder-xray.png'}
                      alt={image.filename}
                      className="w-20 h-20 object-cover rounded-lg border border-gray-300"
                    />
                  </div>

                  {/* Image Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(image.status)}
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(image.status)}`}>
                        {image.status.toUpperCase()}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate mb-1">
                      {image.filename}
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="capitalize">{image.image_type}</span>
                      <span className={`font-semibold ${getQualityColor(image.quality_score)}`}>
                        Score: {image.quality_score.toFixed(0)}/100
                      </span>
                    </div>

                    {/* Failure Reasons */}
                    {image.status === 'failed' && (
                      <div className="mt-2 space-y-1">
                        {getFailureReasons(image).map((reason, idx) => (
                          <div key={idx} className="flex items-center gap-1 text-xs text-red-600">
                            <span>•</span>
                            <span>{reason}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quality Score Circle */}
                  <div className="flex-shrink-0">
                    <div className={`w-16 h-16 rounded-full border-4 ${
                      image.quality_score >= 80 ? 'border-green-500' :
                      image.quality_score >= 60 ? 'border-yellow-500' :
                      'border-red-500'
                    } flex items-center justify-center`}>
                      <span className={`text-lg font-bold ${getQualityColor(image.quality_score)}`}>
                        {image.quality_score.toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {image.status === 'failed' && (
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        reuploadMutation.mutate(image.id);
                      }}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <ArrowPathIcon className="h-4 w-4" />
                      Re-upload
                    </button>
                    {image.can_override && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedImage(image.id);
                          setShowOverrideConfirm(true);
                        }}
                        className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium"
                      >
                        Override
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Image Details Panel */}
        <div className="lg:sticky lg:top-4 h-fit">
          {selectedImg ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 overflow-hidden">
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Image Details
                </h2>

                {/* Full Image Preview */}
                <div className="mb-6 relative">
                  <img
                    src={selectedImg.file || '/placeholder-xray.png'}
                    alt={selectedImg.filename}
                    className="w-full rounded-lg border-2 border-gray-300"
                  />
                  {selectedImg.status === 'failed' && (
                    <div className="absolute inset-0 bg-red-500 bg-opacity-10 rounded-lg border-2 border-red-500 border-dashed">
                      <div className="absolute top-2 right-2 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-medium">
                        Quality Issues Detected
                      </div>
                    </div>
                  )}
                </div>

                {/* Validation Details */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Filename
                    </label>
                    <p className="text-gray-900 dark:text-white mt-1">{selectedImg.filename}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Validation Status
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      {getStatusIcon(selectedImg.status)}
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedImg.status)}`}>
                        {selectedImg.status.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Quality Score
                    </label>
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-2xl font-bold ${getQualityColor(selectedImg.quality_score)}`}>
                          {selectedImg.quality_score.toFixed(0)}/100
                        </span>
                        <span className="text-sm text-gray-500">
                          {selectedImg.quality_score >= 80 ? 'Excellent' :
                           selectedImg.quality_score >= 60 ? 'Good' : 'Poor'}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            selectedImg.quality_score >= 80 ? 'bg-green-500' :
                            selectedImg.quality_score >= 60 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${selectedImg.quality_score}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {selectedImg.status === 'failed' && (
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                        Failure Reasons
                      </label>
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg p-4">
                        <ul className="space-y-2">
                          {getFailureReasons(selectedImg).map((reason, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-red-800 dark:text-red-300">
                              <XCircleIcon className="h-5 w-5 flex-shrink-0 mt-0.5" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Image Type
                    </label>
                    <p className="text-gray-900 dark:text-white mt-1 capitalize">{selectedImg.image_type}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Upload Date
                    </label>
                    <p className="text-gray-900 dark:text-white mt-1">
                      {new Date(selectedImg.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-12 text-center">
              <ExclamationTriangleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Select an image to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Proceed to Diagnosis Button */}
      <div className="mt-8 flex justify-end">
        <button
          disabled={!hasPassedImages}
          className={`px-8 py-3 rounded-lg font-medium text-white transition-colors flex items-center gap-2 ${
            hasPassedImages
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-gray-400 cursor-not-allowed'
          }`}
        >
          Proceed to Diagnosis
          <ArrowRightIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Override Confirmation Modal */}
      {showOverrideConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Override Validation?
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              This will flag the image for human-in-the-loop review and add it to the bad-pics repository.
              The image will be available for diagnosis but marked for expert review.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowOverrideConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => selectedImage && overrideMutation.mutate(selectedImage)}
                className="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                Override & Flag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageQualityValidation;
