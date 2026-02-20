/**
 * Mockup M6 - Image Preprocessing Confirmation Screen
 * Shows before/after comparison and preprocessing details
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircleIcon,
  ClockIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';

// Types
interface PreprocessedImage {
  id: string;
  filename: string;
  original_file: string;
  preprocessed_file: string;
  preprocessing_status: 'in_progress' | 'completed';
  applied_techniques: string[];
  technique_parameters: Record<string, any>;
  metadata: {
    original: {
      resolution: string;
      file_size: string;
      format: string;
    };
    preprocessed: {
      resolution: string;
      file_size: string;
      format: string;
    };
  };
  created_at: string;
  preprocessed_at: string;
}

const ImagePreprocessingConfirmation: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'original' | 'preprocessed' | 'split'>('split');

  // Fetch preprocessing results
  const { data: images = [], isLoading } = useQuery({
    queryKey: ['preprocessing-images'],
    queryFn: async () => {
      const response = await api.get('/images/preprocessing/');
      
      // Mock data for demonstration
      const mockData = Array.isArray(response) ? response : response.results || [];
      return mockData.map((img: any, idx: number) => ({
        id: img.id || `prep-${idx}`,
        filename: img.filename || `image-${idx}.jpg`,
        original_file: img.file || '/placeholder-xray.png',
        preprocessed_file: img.preprocessed_file || img.file || '/placeholder-xray.png',
        preprocessing_status: img.preprocessing_status || 'completed',
        applied_techniques: img.applied_techniques || [
          'Gaussian Blur Removal',
          'CLAHE (Contrast Limited Adaptive Histogram Equalization)',
          'Normalization',
          'Noise Reduction'
        ],
        technique_parameters: img.technique_parameters || {
          gaussian_blur: { kernel_size: 5, sigma: 1.5 },
          clahe: { clip_limit: 2.0, tile_grid_size: [8, 8] },
          normalization: { method: 'min-max', range: [0, 255] },
          denoising: { strength: 10, template_window_size: 7 }
        },
        metadata: {
          original: {
            resolution: img.metadata?.original_resolution || '1920x1080',
            file_size: img.metadata?.original_size || '2.4 MB',
            format: img.metadata?.original_format || 'JPEG'
          },
          preprocessed: {
            resolution: img.metadata?.preprocessed_resolution || '1024x1024',
            file_size: img.metadata?.preprocessed_size || '1.8 MB',
            format: img.metadata?.preprocessed_format || 'PNG'
          }
        },
        created_at: img.created_at || new Date().toISOString(),
        preprocessed_at: img.preprocessed_at || new Date().toISOString(),
      }));
    },
  });

  // Undo preprocessing mutation
  const undoMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const response = await api.post(`/images/${imageId}/undo-preprocessing/`);
      return response;
    },
    onSuccess: () => {
      toast.success('Preprocessing reverted - using original image');
      queryClient.invalidateQueries({ queryKey: ['preprocessing-images'] });
    },
    onError: () => {
      toast.error('Failed to undo preprocessing');
    },
  });

  // Proceed to diagnosis mutation - Navigate to M7 Processing Screen
  const proceedMutation = useMutation({
    mutationFn: async (imageIds: string[]) => {
      // Don't create diagnosis yet - just validate images are ready
      return { imageIds };
    },
    onSuccess: (data) => {
      toast.success('Starting AI analysis...');
      // Navigate to M7 Processing Screen with image IDs
      navigate('/patient/ai-processing', {
        state: { imageIds: data.imageIds }
      });
    },
    onError: () => {
      toast.error('Failed to start diagnosis');
    },
  });

  const selectedImg = images.find((img: PreprocessedImage) => img.id === selectedImage);
  const allCompleted = images.every((img: PreprocessedImage) => img.preprocessing_status === 'completed');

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
          Image Preprocessing Confirmation
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review preprocessed images before proceeding to AI diagnosis. All images are standardized for optimal analysis.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Total Images</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{images.length}</div>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200">
          <div className="text-sm text-yellow-700 dark:text-yellow-400 mb-1">Processing</div>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">
            {images.filter((img: PreprocessedImage) => img.preprocessing_status === 'in_progress').length}
          </div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200">
          <div className="text-sm text-green-700 dark:text-green-400 mb-1">Completed</div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-300">
            {images.filter((img: PreprocessedImage) => img.preprocessing_status === 'completed').length}
          </div>
        </div>
      </div>

      {/* Images Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Images List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Preprocessing Results
          </h2>
          {images.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-12 text-center border border-gray-200">
              <p className="text-gray-500">No images in preprocessing queue</p>
            </div>
          ) : (
            images.map((image: PreprocessedImage) => (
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
                  {/* Before/After Thumbnails */}
                  <div className="flex gap-2">
                    <div className="relative">
                      <img
                        src={image.original_file}
                        alt="Original"
                        className="w-20 h-20 object-cover rounded border border-gray-300"
                      />
                      <div className="absolute -bottom-1 -left-1 bg-gray-700 text-white text-xs px-1.5 py-0.5 rounded">
                        Before
                      </div>
                    </div>
                    <div className="relative">
                      <img
                        src={image.preprocessed_file}
                        alt="Preprocessed"
                        className="w-20 h-20 object-cover rounded border border-green-300"
                      />
                      <div className="absolute -bottom-1 -left-1 bg-green-600 text-white text-xs px-1.5 py-0.5 rounded">
                        After
                      </div>
                    </div>
                  </div>

                  {/* Image Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {image.preprocessing_status === 'completed' ? (
                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                      ) : (
                        <ClockIcon className="h-5 w-5 text-yellow-600 animate-pulse" />
                      )}
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${
                        image.preprocessing_status === 'completed'
                          ? 'bg-green-100 text-green-800 border-green-300'
                          : 'bg-yellow-100 text-yellow-800 border-yellow-300'
                      }`}>
                        {image.preprocessing_status === 'completed' ? 'COMPLETED' : 'PROCESSING'}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate mb-1">
                      {image.filename}
                    </h3>
                    <div className="text-xs text-gray-500">
                      {image.applied_techniques.length} techniques applied
                    </div>
                  </div>

                  {/* Status Icon */}
                  <div className="flex-shrink-0">
                    {image.preprocessing_status === 'completed' && (
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <CheckCircleIcon className="h-6 w-6 text-green-600" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Image Details Panel */}
        <div className="lg:sticky lg:top-4 h-fit">
          {selectedImg ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200">
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Preprocessing Details
                </h2>

                {/* View Mode Toggle */}
                <div className="flex gap-2 mb-4 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
                  <button
                    onClick={() => setViewMode('original')}
                    className={`flex-1 py-2 px-3 rounded text-sm font-medium transition-colors ${
                      viewMode === 'original'
                        ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    Original
                  </button>
                  <button
                    onClick={() => setViewMode('split')}
                    className={`flex-1 py-2 px-3 rounded text-sm font-medium transition-colors flex items-center justify-center gap-1 ${
                      viewMode === 'split'
                        ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <ArrowsRightLeftIcon className="h-4 w-4" />
                    Compare
                  </button>
                  <button
                    onClick={() => setViewMode('preprocessed')}
                    className={`flex-1 py-2 px-3 rounded text-sm font-medium transition-colors ${
                      viewMode === 'preprocessed'
                        ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    Preprocessed
                  </button>
                </div>

                {/* Image Comparison */}
                <div className="mb-6">
                  {viewMode === 'split' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Original</div>
                        <img
                          src={selectedImg.original_file}
                          alt="Original"
                          className="w-full rounded-lg border-2 border-gray-300"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Preprocessed</div>
                        <img
                          src={selectedImg.preprocessed_file}
                          alt="Preprocessed"
                          className="w-full rounded-lg border-2 border-green-300"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                        {viewMode === 'original' ? 'Original Image' : 'Preprocessed Image'}
                      </div>
                      <img
                        src={viewMode === 'original' ? selectedImg.original_file : selectedImg.preprocessed_file}
                        alt={viewMode}
                        className="w-full rounded-lg border-2 border-gray-300"
                      />
                    </div>
                  )}
                </div>

                {/* Preprocessing Status */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Processing Status
                  </label>
                  <div className="flex items-center gap-2">
                    {selectedImg.preprocessing_status === 'completed' ? (
                      <CheckCircleIcon className="h-6 w-6 text-green-600" />
                    ) : (
                      <ClockIcon className="h-6 w-6 text-yellow-600 animate-pulse" />
                    )}
                    <span className={`px-3 py-1.5 rounded-full text-sm font-medium border ${
                      selectedImg.preprocessing_status === 'completed'
                        ? 'bg-green-100 text-green-800 border-green-300'
                        : 'bg-yellow-100 text-yellow-800 border-yellow-300'
                    }`}>
                      {selectedImg.preprocessing_status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                </div>

                {/* Applied Techniques */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Applied Preprocessing Techniques
                  </label>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-4">
                    <ul className="space-y-2">
                      {selectedImg.applied_techniques.map((technique: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-blue-900 dark:text-blue-300">
                          <CheckCircleIcon className="h-5 w-5 flex-shrink-0 mt-0.5" />
                          <div>
                            <div className="font-medium">{technique}</div>
                            {selectedImg.technique_parameters && (
                              <div className="text-xs text-blue-700 dark:text-blue-400 mt-0.5">
                                {Object.entries(selectedImg.technique_parameters[technique.toLowerCase().split(' ')[0]] || {}).map(([key, value]) => (
                                  <span key={key} className="mr-3">
                                    {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Metadata Comparison */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    Image Metadata
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {/* Original */}
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                      <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Original</div>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Resolution:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.original.resolution}</span>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Size:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.original.file_size}</span>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Format:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.original.format}</span>
                        </div>
                      </div>
                    </div>

                    {/* Preprocessed */}
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200">
                      <div className="text-xs font-medium text-green-700 dark:text-green-400 mb-2">Preprocessed</div>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Resolution:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.preprocessed.resolution}</span>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Size:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.preprocessed.file_size}</span>
                        </div>
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Format:</span>
                          <span className="ml-1 text-gray-900 dark:text-white">{selectedImg.metadata.preprocessed.format}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {selectedImg.preprocessing_status === 'completed' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => undoMutation.mutate(selectedImg.id)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <ArrowPathIcon className="h-4 w-4" />
                      Undo & Use Original
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-12 text-center">
              <ArrowsRightLeftIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Select an image to view preprocessing details</p>
            </div>
          )}
        </div>
      </div>

      {/* Proceed to Diagnosis Button */}
      <div className="mt-8 flex justify-end">
        <button
          disabled={!allCompleted}
          onClick={() => proceedMutation.mutate(images.map((img: PreprocessedImage) => img.id))}
          className={`px-8 py-3 rounded-lg font-medium text-white transition-colors flex items-center gap-2 ${
            allCompleted
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-gray-400 cursor-not-allowed'
          }`}
        >
          Proceed to AI Diagnosis
          <ArrowRightIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default ImagePreprocessingConfirmation;
