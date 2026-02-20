import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Loading } from '../../components/common/Loading';
import {
  ArrowDownTrayIcon,
  CalendarIcon,
  CheckCircleIcon,
  MapIcon,
  ChartBarIcon,
  PhotoIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const DiagnosisResults: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [diagnosis, setDiagnosis] = useState<any>(null);
  const [image, setImage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchDiagnosisData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchDiagnosisData = async () => {
    try {
      setLoading(true);
      const diagnosisData = await api.getDiagnosis(id!);
      setDiagnosis(diagnosisData);
      // Image data is included in diagnosis.image_details from backend
      setImage(diagnosisData.image_details || (diagnosisData.image ? { id: diagnosisData.image } : null));
    } catch (error) {
      console.error('Error fetching diagnosis:', error);
      toast.error('Failed to load diagnosis results');
    } finally {
      setLoading(false);
    }
  };

  const getConditionSeverity = (condition: string): 'success' | 'warning' | 'error' => {
    const lowerCondition = condition.toLowerCase();
    if (lowerCondition.includes('healthy') || lowerCondition.includes('normal')) {
      return 'success';
    } else if (lowerCondition.includes('severe') || lowerCondition.includes('critical')) {
      return 'error';
    }
    return 'warning';
  };

  if (loading) {
    return (
      <DashboardLayout role="patient">
        <Loading message="Loading diagnosis results..." />
      </DashboardLayout>
    );
  }

  if (!diagnosis) {
    return (
      <DashboardLayout role="patient">
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">Diagnosis not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Diagnosis Results</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Analysis completed on {format(new Date(diagnosis.created_at), 'MMM dd, yyyy')}
            </p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline">
              <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
              Download Report
            </Button>
            <Button onClick={() => navigate('/patient/appointments')}>
              <CalendarIcon className="h-5 w-5 mr-2" />
              Book Appointment
            </Button>
          </div>
        </div>

        {/* Status Banner */}
        <Card className={diagnosis.status === 'CONFIRMED' ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}>
          <div className="flex items-center space-x-4">
            {diagnosis.status === 'CONFIRMED' ? (
              <CheckCircleIcon className="h-8 w-8 text-green-600" />
            ) : (
              <div className="h-8 w-8 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
            )}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {diagnosis.status === 'CONFIRMED'
                  ? 'Diagnosis Validated by Dentist'
                  : 'Awaiting Dentist Validation'}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {diagnosis.status === 'CONFIRMED'
                  ? 'This diagnosis has been reviewed and confirmed by a licensed dentist.'
                  : 'A dentist will review this AI diagnosis within 24-48 hours.'}
              </p>
            </div>
          </div>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* X-Ray Image */}
          <div className="lg:col-span-2">
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">X-Ray Image with AI Analysis</h2>
              {image && (image.file_url || image.thumbnail_url) && (
                <div className="relative">
                  <img
                    src={image.file_url || image.thumbnail_url}
                    alt="Dental X-Ray"
                    className="w-full h-auto rounded-lg border border-gray-200 dark:border-gray-700"
                  />
                  {diagnosis.heatmap_data && (
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 to-yellow-500/20 rounded-lg pointer-events-none"></div>
                  )}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">AI Confidence Score</span>
                <div className="flex items-center space-x-2">
                  <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-green-500 rounded-full"
                      style={{ width: `${(diagnosis.confidence_score ?? 0.85) * 100}%` }}
                    ></div>
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {((diagnosis.confidence_score ?? 0.85) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </Card>

            {/* Detailed Findings */}
            <Card className="mt-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Detailed Findings</h2>
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">
                  {diagnosis.findings || diagnosis.primary_diagnosis ||
                    'The AI has analyzed your dental X-ray and identified potential areas of concern. A detailed report will be available once validated by a dentist.'}
                </p>
                {diagnosis.review_notes && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Dentist&apos;s Notes:</h4>
                    <p className="text-gray-700">{diagnosis.review_notes}</p>
                  </div>
                )}
              </div>
            </Card>

            {/* Module 3: Explainable AI Interface */}
            <Card className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                🔍 Explainable AI Tools
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Explore detailed AI analysis and explanations
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                {/* M12: Heatmap Visualization */}
                <button
                  onClick={() => navigate(`/patient/heatmap/${id}`)}
                  className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700 group"
                >
                  <MapIcon className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white text-center">
                    Heatmap View
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">
                    AI attention areas
                  </span>
                </button>

                {/* M14: Confidence Scores */}
                <button
                  onClick={() => navigate(`/patient/confidence/${id}`)}
                  className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700 group"
                >
                  <ChartBarIcon className="w-8 h-8 text-green-600 dark:text-green-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white text-center">
                    Confidence Scores
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">
                    AI certainty levels
                  </span>
                </button>

                {/* M15: Image Comparison */}
                <button
                  onClick={() => navigate(`/patient/image-comparison/${id}`)}
                  className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700 group"
                >
                  <PhotoIcon className="w-8 h-8 text-purple-600 dark:text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white text-center">
                    Image Comparison
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">
                    Original vs annotated
                  </span>
                </button>

                {/* M16: Condition Timeline */}
                <button
                  onClick={() => navigate(`/patient/condition-timeline/${diagnosis.patient || 1}`)}
                  className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700 group"
                >
                  <ClockIcon className="w-8 h-8 text-orange-600 dark:text-orange-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white text-center">
                    Health Timeline
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 text-center mt-1">
                    Track progression
                  </span>
                </button>
              </div>

              <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-800 dark:text-blue-300">
                  💡 <strong>Tip:</strong> Use these tools to understand how our AI reached its conclusions and track your dental health over time.
                </p>
              </div>
            </Card>
          </div>

          {/* Diagnosis Summary */}
          <div className="lg:col-span-1">
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Diagnosis Summary</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Status</label>
                  <div className="mt-1">
                    <Badge variant={diagnosis.status === 'CONFIRMED' ? 'success' : 'warning'}>
                      {diagnosis.status === 'CONFIRMED' ? 'Validated' : 'Pending Review'}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Primary Condition</label>
                  <div className="mt-1">
                    <Badge variant={getConditionSeverity(diagnosis.primary_diagnosis || '')}>
                      {diagnosis.primary_diagnosis?.split('.')[0] || 'Under Analysis'}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Analyzed On</label>
                  <p className="mt-1 text-gray-900 dark:text-white">
                    {format(new Date(diagnosis.created_at), 'MMM dd, yyyy h:mm a')}
                  </p>
                </div>

                {diagnosis.reviewed_at && (
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Validated On</label>
                    <p className="mt-1 text-gray-900 dark:text-white">
                      {format(new Date(diagnosis.reviewed_at), 'MMM dd, yyyy h:mm a')}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Recommendations */}
            <Card className="mt-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recommendations</h2>
              {diagnosis.recommendations ? (
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{diagnosis.recommendations}</p>
              ) : (
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span className="text-sm text-gray-700">Schedule an in-person consultation with a dentist</span>
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span className="text-sm text-gray-700">Maintain regular dental hygiene practices</span>
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span className="text-sm text-gray-700">Monitor any symptoms and report changes</span>
                  </li>
                </ul>
              )}
              <Button fullWidth className="mt-6" onClick={() => navigate('/patient/appointments')}>
                Book Appointment Now
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DiagnosisResults;

