/**
 * Mockup M5 - Bad-Pics Review & Human-in-the-Loop Review Screen
 * For administrators and designated dentists to review flagged images
 */

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircleIcon,
  XCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { format } from 'date-fns';

// Types
interface FlaggedImage {
  id: string;
  filename: string;
  file: string;
  upload_date: string;
  patient_id_masked: string;
  vlm_score: number;
  failure_reasons: string[];
  issue_type: string;
  review_status: 'pending' | 'reviewed';
  reviewer_decision?: 'true_negative' | 'false_negative';
  reviewer_notes?: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

interface FilterOptions {
  dateFrom: string;
  dateTo: string;
  issueType: string;
  scoreRange: [number, number];
  reviewStatus: string;
}

const BadPicsReview: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    dateFrom: '',
    dateTo: '',
    issueType: '',
    scoreRange: [0, 100],
    reviewStatus: 'all',
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch flagged images
  const { data: flaggedImages = [], isLoading } = useQuery({
    queryKey: ['flagged-images', filters, searchQuery],
    queryFn: async () => {
      const response = await api.get('/images/flagged/', {
        params: {
          ...filters,
          search: searchQuery,
        },
      });
      
      // Mock data for demonstration
      const mockData = Array.isArray(response) ? response : response.results || [];
      return mockData.map((img: any, idx: number) => ({
        id: img.id || `mock-${idx}`,
        filename: img.filename || `image-${idx}.jpg`,
        file: img.file || '/placeholder-xray.png',
        upload_date: img.created_at || new Date().toISOString(),
        patient_id_masked: `PT-****${Math.floor(1000 + Math.random() * 9000)}`,
        vlm_score: (img.quality_score || Math.random() * 60) * 100,
        failure_reasons: img.metadata?.quality_issues || ['Low quality', 'Blurry'],
        issue_type: img.metadata?.primary_issue || 'blur',
        review_status: img.review_status || 'pending',
        reviewer_decision: img.reviewer_decision,
        reviewer_notes: img.reviewer_notes,
        reviewed_at: img.reviewed_at,
        reviewed_by: img.reviewed_by,
      }));
    },
  });

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ imageIds, decision, issueType, notes }: {
      imageIds: string[];
      decision: 'true_negative' | 'false_negative';
      issueType?: string;
      notes?: string;
    }) => {
      const response = await api.post('/images/bulk-review/', {
        image_ids: imageIds,
        decision,
        issue_type: issueType,
        notes,
      });
      return response;
    },
    onSuccess: () => {
      toast.success('Review submitted successfully');
      setSelectedImages([]);
      queryClient.invalidateQueries({ queryKey: ['flagged-images'] });
    },
    onError: () => {
      toast.error('Failed to submit review');
    },
  });

  // Submit for retraining mutation
  const retrainingMutation = useMutation({
    mutationFn: async (imageIds: string[]) => {
      const response = await api.post('/images/submit-for-retraining/', {
        image_ids: imageIds,
      });
      return response;
    },
    onSuccess: () => {
      toast.success('Images submitted for VLM retraining');
      setSelectedImages([]);
      queryClient.invalidateQueries({ queryKey: ['flagged-images'] });
    },
    onError: () => {
      toast.error('Failed to submit for retraining');
    },
  });

  const handleSelectImage = (id: string) => {
    setSelectedImages(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedImages.length === flaggedImages.length) {
      setSelectedImages([]);
    } else {
      setSelectedImages(flaggedImages.map((img: FlaggedImage) => img.id));
    }
  };

  const handleBatchReview = (decision: 'true_negative' | 'false_negative') => {
    if (selectedImages.length === 0) {
      toast.error('Please select images to review');
      return;
    }
    if (selectedImages.length > 50) {
      toast.error('Batch actions are limited to 50 images at a time');
      return;
    }
    reviewMutation.mutate({
      imageIds: selectedImages,
      decision,
    });
  };

  const selectedImg = flaggedImages.find((img: FlaggedImage) => img.id === selectedImage);

  // Calculate statistics
  const stats = {
    total: flaggedImages.length,
    pending: flaggedImages.filter((img: FlaggedImage) => img.review_status === 'pending').length,
    reviewed: flaggedImages.filter((img: FlaggedImage) => img.review_status === 'reviewed').length,
    falseNegativeRate: flaggedImages.length > 0
      ? (flaggedImages.filter((img: FlaggedImage) => img.reviewer_decision === 'false_negative').length / flaggedImages.length * 100).toFixed(1)
      : 0,
  };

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
          Bad-Pics Review & Human-in-the-Loop
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review images flagged by the VLM as poor quality. Your feedback improves the AI model.
        </p>
      </div>

      {/* Statistics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Total Flagged</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200">
          <div className="text-sm text-yellow-700 dark:text-yellow-400 mb-1">Pending Review</div>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-300">{stats.pending}</div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200">
          <div className="text-sm text-green-700 dark:text-green-400 mb-1">Reviewed</div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-300">{stats.reviewed}</div>
          <div className="text-xs text-green-600 mt-1">
            {stats.total > 0 ? ((stats.reviewed / stats.total) * 100).toFixed(0) : 0}% completion rate
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200">
          <div className="text-sm text-red-700 dark:text-red-400 mb-1">False Negative Rate</div>
          <div className="text-2xl font-bold text-red-900 dark:text-red-300">{stats.falseNegativeRate}%</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by patient ID, filename..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <FunnelIcon className="h-5 w-5" />
            Filters
            {showFilters && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">Active</span>}
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Type</label>
              <select
                value={filters.issueType}
                onChange={(e) => setFilters({ ...filters, issueType: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="">All Types</option>
                <option value="blur">Blur</option>
                <option value="dark">Dark/Lighting</option>
                <option value="orientation">Orientation</option>
                <option value="format">Format</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Review Status</label>
              <select
                value={filters.reviewStatus}
                onChange={(e) => setFilters({ ...filters, reviewStatus: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="all">All</option>
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Batch Actions */}
      {selectedImages.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
                {selectedImages.length} image{selectedImages.length > 1 ? 's' : ''} selected
              </span>
              <button
                onClick={() => setSelectedImages([])}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Clear selection
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleBatchReview('true_negative')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <CheckCircleIcon className="h-4 w-4" />
                Mark as Correctly Flagged
              </button>
              <button
                onClick={() => handleBatchReview('false_negative')}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <XCircleIcon className="h-4 w-4" />
                Mark as Incorrectly Flagged
              </button>
              <button
                onClick={() => retrainingMutation.mutate(selectedImages)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <ArrowPathIcon className="h-4 w-4" />
                Submit for Retraining
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Images Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Images Gallery */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Flagged Images Gallery
            </h2>
            <button
              onClick={handleSelectAll}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {selectedImages.length === flaggedImages.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          {flaggedImages.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-12 text-center border border-gray-200">
              <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <p className="text-gray-500">No flagged images to review</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {flaggedImages.map((image: FlaggedImage) => (
                <div
                  key={image.id}
                  onClick={() => setSelectedImage(image.id)}
                  className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === image.id
                      ? 'border-blue-500 shadow-lg'
                      : selectedImages.includes(image.id)
                      ? 'border-green-500'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {/* Selection Checkbox */}
                  <div className="absolute top-2 left-2 z-10">
                    <input
                      type="checkbox"
                      checked={selectedImages.includes(image.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleSelectImage(image.id);
                      }}
                      className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>

                  {/* Review Status Badge */}
                  {image.review_status === 'reviewed' && (
                    <div className="absolute top-2 right-2 z-10">
                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                        Reviewed
                      </span>
                    </div>
                  )}

                  {/* Image */}
                  <img
                    src={image.file}
                    alt={image.filename}
                    className="w-full h-48 object-cover"
                  />

                  {/* Image Info Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-3">
                    <p className="text-white text-sm font-medium truncate">{image.patient_id_masked}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-300">
                        Score: {image.vlm_score.toFixed(0)}
                      </span>
                      <span className="text-xs text-gray-300 capitalize">
                        {image.issue_type}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Image Details Panel */}
        <div className="lg:sticky lg:top-4 h-fit">
          {selectedImg ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200">
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Image Details
                </h2>

                {/* Full Image */}
                <div className="mb-6">
                  <img
                    src={selectedImg.file}
                    alt={selectedImg.filename}
                    className="w-full rounded-lg border-2 border-gray-300"
                  />
                </div>

                {/* Details */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Patient ID (Anonymized)
                      </label>
                      <p className="text-gray-900 dark:text-white mt-1 font-mono">
                        {selectedImg.patient_id_masked}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Upload Date
                      </label>
                      <p className="text-gray-900 dark:text-white mt-1">
                        {format(new Date(selectedImg.upload_date), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      VLM Quality Score
                    </label>
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-2xl font-bold text-red-600">
                          {selectedImg.vlm_score.toFixed(0)}/100
                        </span>
                        <span className="text-sm text-gray-500">Poor Quality</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-red-500 h-2 rounded-full"
                          style={{ width: `${selectedImg.vlm_score}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      Failure Reasons (VLM Detected)
                    </label>
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg p-3">
                      <ul className="space-y-1">
                        {selectedImg.failure_reasons.map((reason: string, idx: number) => (
                          <li key={idx} className="text-sm text-red-800 dark:text-red-300 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Issue Type
                    </label>
                    <p className="text-gray-900 dark:text-white mt-1 capitalize">
                      {selectedImg.issue_type}
                    </p>
                  </div>

                  {selectedImg.review_status === 'reviewed' && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Reviewer Decision
                        </label>
                        <div className="mt-1">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            selectedImg.reviewer_decision === 'true_negative'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {selectedImg.reviewer_decision === 'true_negative'
                              ? 'Correctly Flagged'
                              : 'Incorrectly Flagged'}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Reviewed By
                        </label>
                        <p className="text-gray-900 dark:text-white mt-1">
                          {selectedImg.reviewed_by || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Review Date
                        </label>
                        <p className="text-gray-900 dark:text-white mt-1">
                          {selectedImg.reviewed_at
                            ? format(new Date(selectedImg.reviewed_at), 'MMM dd, yyyy HH:mm')
                            : 'N/A'}
                        </p>
                      </div>
                    </>
                  )}

                  {/* Review Actions */}
                  {selectedImg.review_status === 'pending' && (
                    <div className="pt-4 border-t border-gray-200">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 block">
                        Human Reviewer Decision
                      </label>
                      <div className="space-y-2">
                        <button
                          onClick={() => reviewMutation.mutate({
                            imageIds: [selectedImg.id],
                            decision: 'true_negative',
                          })}
                          className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircleIcon className="h-5 w-5" />
                          Correctly Flagged (True Negative)
                        </button>
                        <button
                          onClick={() => reviewMutation.mutate({
                            imageIds: [selectedImg.id],
                            decision: 'false_negative',
                          })}
                          className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                        >
                          <XCircleIcon className="h-5 w-5" />
                          Incorrectly Flagged (False Negative)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-12 text-center">
              <MagnifyingGlassIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Select an image to view details and review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BadPicsReview;
