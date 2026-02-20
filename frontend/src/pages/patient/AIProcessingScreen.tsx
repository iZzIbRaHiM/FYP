/**
 * M7: AI Disease Detection Processing Screen
 * Shows real-time progress while AI analyzes dental images
 * 
 * Functional Requirements:
 * FR7.1: Processing status indicator (Analyzing, Detecting, Generating)
 * FR7.2: Progress bar with completion percentage
 * FR7.3: Animation/visual feedback during processing
 * FR7.4: Estimated time remaining
 * FR7.5: Processing stage descriptions
 * FR7.6: Cancel processing option
 * FR7.7: Multi-image queue display
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  SparklesIcon,
  ClockIcon,
  XCircleIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import toast from 'react-hot-toast';
import api from '../../services/api';

// Processing stages with descriptions
interface ProcessingStage {
  id: number;
  name: string;
  description: string;
  duration: number; // seconds
  color: string;
}

interface ImageQueueItem {
  id: string;
  filename: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
}

const PROCESSING_STAGES: ProcessingStage[] = [
  {
    id: 1,
    name: 'Analyzing Image',
    description: 'Loading and validating image data',
    duration: 2,
    color: 'cyan',
  },
  {
    id: 2,
    name: 'Detecting Diseases',
    description: 'Running Swin-UNet segmentation model',
    duration: 5,
    color: 'purple',
  },
  {
    id: 3,
    name: 'Classification',
    description: 'Running ViT classification model',
    duration: 4,
    color: 'indigo',
  },
  {
    id: 4,
    name: 'Generating Heatmaps',
    description: 'Creating attention visualization maps',
    duration: 3,
    color: 'teal',
  },
  {
    id: 5,
    name: 'Generating Results',
    description: 'Compiling diagnostic report',
    duration: 2,
    color: 'green',
  },
];

const AIProcessingScreen: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get image IDs from navigation state
  const imageIds = location.state?.imageIds || [];
  
  // FR7.2: Progress tracking
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  
  // FR7.4: Time estimation
  const [timeRemaining, setTimeRemaining] = useState(16); // Total seconds
  
  // FR7.7: Image queue
  const [imageQueue, setImageQueue] = useState<ImageQueueItem[]>([]);
  
  // FR7.6: Cancellation
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  
  // Processing state
  const [isProcessing, setIsProcessing] = useState(true);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [diagnosisId, setDiagnosisId] = useState<string | null>(null);

  // Initialize image queue
  useEffect(() => {
    if (imageIds.length === 0) {
      toast.error('No images to process');
      navigate('/patient/upload');
      return;
    }

    // Initialize queue
    const queue: ImageQueueItem[] = imageIds.map((id: string, index: number) => ({
      id,
      filename: `image-${index + 1}.jpg`,
      status: index === 0 ? 'processing' : 'pending',
      progress: 0,
    }));
    setImageQueue(queue);
  }, [imageIds, navigate]);

  // FR7.1, FR7.2, FR7.3, FR7.4, FR7.5: Progress simulation
  useEffect(() => {
    if (!isProcessing || isCancelling) return;

    const totalDuration = PROCESSING_STAGES.reduce((sum, stage) => sum + stage.duration, 0);
    let elapsedTime = 0;

    const interval = setInterval(() => {
      elapsedTime += 0.1;

      // Calculate which stage we're in
      let cumulativeTime = 0;
      let currentStageIndex = 0;
      let stageElapsed = 0;

      for (let i = 0; i < PROCESSING_STAGES.length; i++) {
        if (elapsedTime < cumulativeTime + PROCESSING_STAGES[i].duration) {
          currentStageIndex = i;
          stageElapsed = elapsedTime - cumulativeTime;
          break;
        }
        cumulativeTime += PROCESSING_STAGES[i].duration;
      }

      // Update progress
      const overall = Math.min((elapsedTime / totalDuration) * 100, 100);
      const stage = (stageElapsed / PROCESSING_STAGES[currentStageIndex].duration) * 100;

      setOverallProgress(overall);
      setCurrentStage(currentStageIndex);
      setStageProgress(stage);
      setTimeRemaining(Math.max(Math.ceil(totalDuration - elapsedTime), 0));

      // Update queue progress for current image
      setImageQueue(prev => prev.map((img, idx) => 
        idx === 0 ? { ...img, progress: overall } : img
      ));

      // Complete processing
      if (elapsedTime >= totalDuration) {
        clearInterval(interval);
        completeProcessing();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isProcessing, isCancelling]);

  // Complete processing and navigate to results
  const completeProcessing = async () => {
    try {
      // Mark first image as completed
      setImageQueue(prev => prev.map((img, idx) => 
        idx === 0 ? { ...img, status: 'completed', progress: 100 } : img
      ));

      // Simulate API call to get diagnosis results
      // In production, this would be a real API call
      const response = await api.post('/diagnoses/batch-create/', {
        image_ids: imageIds,
      });

      const diagId = response.data?.diagnoses?.[0]?.id || '1';
      setDiagnosisId(diagId);

      // Wait a moment to show completion
      setTimeout(() => {
        toast.success('Analysis complete!');
        navigate(`/patient/ai-diagnostic-results/${diagId}`);
      }, 1000);
    } catch (error: any) {
      console.error('Error completing processing:', error);
      setProcessingError('Failed to generate diagnosis. Please try again.');
      setIsProcessing(false);
    }
  };

  // FR7.6: Cancel processing
  const handleCancelClick = () => {
    setShowCancelDialog(true);
  };

  const confirmCancel = async () => {
    try {
      setIsCancelling(true);
      setShowCancelDialog(false);

      // Cancel API request (if applicable)
      // await api.post('/diagnoses/cancel/', { image_ids: imageIds });

      toast.success('Processing cancelled');
      navigate('/patient/preprocessing');
    } catch (error) {
      console.error('Error cancelling:', error);
      toast.error('Failed to cancel processing');
      setIsCancelling(false);
    }
  };

  // Retry on error
  const handleRetry = () => {
    setProcessingError(null);
    setIsProcessing(true);
    setOverallProgress(0);
    setCurrentStage(0);
    setStageProgress(0);
    setTimeRemaining(16);
  };

  const getStageColor = (color: string) => {
    const colors: Record<string, string> = {
      cyan: 'text-primary-600 dark:text-primary-400',
      purple: 'text-secondary-600 dark:text-secondary-400',
      indigo: 'text-indigo-600 dark:text-indigo-400',
      teal: 'text-cyan-600 dark:text-cyan-400',
      green: 'text-green-600 dark:text-green-400',
    };
    return colors[color] || 'text-gray-600 dark:text-gray-400';
  };

  const getQueueStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200';
      case 'processing':
        return 'bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200';
      case 'failed':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400';
    }
  };

  return (
    <DashboardLayout role="patient">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            🧠 AI Analysis in Progress
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Please wait while our AI analyzes your dental images
          </p>
        </div>

        {/* Error State */}
        {processingError && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <ExclamationCircleIcon className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-red-900 dark:text-red-200 mb-1">
                  Processing Error
                </h3>
                <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                  {processingError}
                </p>
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Retry Analysis
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Processing Card */}
        {!processingError && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8 mb-6">
            {/* FR7.3: Animated AI Icon */}
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center animate-pulse">
                  <SparklesIcon className="w-12 h-12 text-white" />
                </div>
                {/* Rotating ring */}
                <div className="absolute inset-0 border-4 border-transparent border-t-primary-400 rounded-full animate-spin"></div>
              </div>
            </div>

            {/* FR7.1: Current Stage Name */}
            <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">
              {PROCESSING_STAGES[currentStage]?.name}
            </h2>

            {/* FR7.5: Stage Description */}
            <p className={`text-center mb-6 font-medium ${getStageColor(PROCESSING_STAGES[currentStage]?.color)}`}>
              {PROCESSING_STAGES[currentStage]?.description}
            </p>

            {/* FR7.2: Overall Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Overall Progress
                </span>
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  {Math.round(overallProgress)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-primary-600 to-secondary-600 h-3 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${overallProgress}%` }}
                ></div>
              </div>
            </div>

            {/* Stage Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Current Stage Progress
                </span>
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  {Math.round(stageProgress)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary-500 h-2 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${stageProgress}%` }}
                ></div>
              </div>
            </div>

            {/* FR7.4: Time Remaining */}
            <div className="flex items-center justify-center gap-2 mb-6 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <ClockIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Estimated time remaining:
              </span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {timeRemaining}s
              </span>
            </div>

            {/* Processing Stages Timeline */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                Processing Stages:
              </h3>
              <div className="space-y-3">
                {PROCESSING_STAGES.map((stage, index) => {
                  const isCompleted = index < currentStage;
                  const isCurrent = index === currentStage;
                  const isPending = index > currentStage;

                  return (
                    <div
                      key={stage.id}
                      className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                        isCurrent
                          ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800'
                          : isCompleted
                          ? 'bg-green-50 dark:bg-green-900/20'
                          : 'bg-gray-50 dark:bg-gray-750'
                      }`}
                    >
                      {/* Status Icon */}
                      <div className="flex-shrink-0">
                        {isCompleted ? (
                          <CheckCircleIcon className="w-6 h-6 text-green-600 dark:text-green-400" />
                        ) : isCurrent ? (
                          <div className="w-6 h-6 border-3 border-primary-600 dark:border-primary-400 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600"></div>
                        )}
                      </div>

                      {/* Stage Info */}
                      <div className="flex-1">
                        <div className={`text-sm font-medium ${
                          isCompleted
                            ? 'text-green-900 dark:text-green-200'
                            : isCurrent
                            ? 'text-blue-900 dark:text-blue-200'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {stage.name}
                        </div>
                        <div className={`text-xs ${
                          isCurrent
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-gray-500 dark:text-gray-500'
                        }`}>
                          {stage.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* FR7.7: Multi-Image Queue Display */}
        {imageQueue.length > 1 && !processingError && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Processing Queue ({imageQueue.filter(img => img.status === 'completed').length}/{imageQueue.length} completed)
            </h3>
            <div className="space-y-3">
              {imageQueue.map((image, index) => (
                <div
                  key={image.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-750 rounded-lg"
                >
                  {/* Queue Number */}
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                      {index + 1}
                    </span>
                  </div>

                  {/* Filename */}
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {image.filename}
                    </div>
                    {image.status === 'processing' && (
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-2">
                        <div
                          className="bg-primary-500 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${image.progress}%` }}
                        ></div>
                      </div>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getQueueStatusColor(image.status)}`}>
                      {image.status.charAt(0).toUpperCase() + image.status.slice(1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FR7.6: Cancel Button */}
        {!processingError && (
          <div className="flex justify-center">
            <button
              onClick={handleCancelClick}
              disabled={isCancelling}
              className="px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircleIcon className="w-5 h-5" />
              {isCancelling ? 'Cancelling...' : 'Cancel Processing'}
            </button>
          </div>
        )}

        {/* Cancel Confirmation Dialog */}
        {showCancelDialog && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={() => setShowCancelDialog(false)}
            ></div>

            {/* Dialog */}
            <div className="flex min-h-full items-center justify-center p-4">
              <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                  Cancel Processing?
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Are you sure you want to cancel the AI analysis? All progress will be lost and you'll need to start over.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowCancelDialog(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                  >
                    Continue Processing
                  </button>
                  <button
                    onClick={confirmCancel}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Yes, Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AIProcessingScreen;
