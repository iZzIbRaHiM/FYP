/**
 * AI Verification Page (Dentist) - BITE AI Platform
 * Review and validate AI-generated diagnoses with expert opinion
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  EyeIcon,
  DocumentTextIcon,
  SparklesIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import Input from '../../components/common/Input';
import api from '../../services/api';

interface Diagnosis {
  id: number;
  patient_name?: string;
  image?: {
    id: number;
    patient?: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
    } | null;
    image_url?: string;
    uploaded_at?: string;
  };
  primary_diagnosis: string;
  confidence_score: number;
  severity: string;
  status: string;
  findings: string;
  recommendations: string;
  reviewed_by: any;
  review_notes: string;
  reviewed_at: string | null;
  created_at: string;
  heatmap_image?: string;
}

const AIVerification: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<Diagnosis | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [stats, setStats] = useState({
    pendingCount: 0,
    approvedToday: 0,
    rejectedToday: 0,
    accuracy: '0.0',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDiagnoses();
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab]);

  // Map frontend status to backend status
  const statusMap = {
    pending: 'PENDING_REVIEW',
    approved: 'CONFIRMED',
    rejected: 'REJECTED',
  };

  const fetchDiagnoses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/diagnoses/', {
        params: { status: statusMap[selectedTab] },
      });
      const list = Array.isArray(response) ? response : (response.results || response.data || []);
      setDiagnoses(list);
    } catch (error) {
      console.error('Error fetching diagnoses:', error);
      setDiagnoses([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      const [pending, approved, rejected] = await Promise.all([
        api.get('/diagnoses/', { params: { status: 'PENDING_REVIEW' } }),
        api.get('/diagnoses/', { params: { status: 'CONFIRMED' } }),
        api.get('/diagnoses/', { params: { status: 'REJECTED' } }),
      ]);

      const approvedToday = (approved.results || []).filter((d: any) => 
        format(new Date(d.reviewed_at || d.updated_at), 'yyyy-MM-dd') === today
      );
      
      const rejectedToday = (rejected.results || []).filter((d: any) => 
        format(new Date(d.reviewed_at || d.updated_at), 'yyyy-MM-dd') === today
      );

      const totalReviewed = (approved.results || []).length + (rejected.results || []).length;
      const totalApproved = (approved.results || []).length;
      const accuracy = totalReviewed > 0 ? ((totalApproved / totalReviewed) * 100).toFixed(1) : '0.0';

      setStats({
        pendingCount: (pending.results || []).length,
        approvedToday: approvedToday.length,
        rejectedToday: rejectedToday.length,
        accuracy,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleReview = async (diagnosisId: number, status: 'CONFIRMED' | 'REJECTED') => {
    try {
      setSubmitting(true);
      await api.patch(`/diagnoses/${diagnosisId}/review/`, {
        status,
        review_notes: reviewNotes,
      });
      
      await fetchDiagnoses();
      await fetchStats();
      
      setSelectedDiagnosis(null);
      setReviewNotes('');
    } catch (error) {
      console.error('Error reviewing diagnosis:', error);
      alert('Failed to review diagnosis. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDiagnoses = diagnoses.filter((diagnosis) => {
    const patient = diagnosis?.image?.patient ?? null;
    const patientName = patient
      ? `${patient.first_name || ''} ${patient.last_name || ''}`.trim().toLowerCase()
      : (diagnosis.patient_name || '').toLowerCase();
    const searchLower = searchQuery.toLowerCase();
    return (
      patientName.includes(searchLower) ||
      (patient?.email || '').toLowerCase().includes(searchLower) ||
      (diagnosis.primary_diagnosis || '').toLowerCase().includes(searchLower)
    );
  });

  const getSeverityBadge = (severity: string): 'success' | 'warning' | 'error' | 'info' | 'neutral' => {
    switch (severity.toUpperCase()) {
      case 'NORMAL':
        return 'success';
      case 'MILD':
        return 'info';
      case 'MODERATE':
        return 'warning';
      case 'SEVERE':
        return 'error';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Verification</h1>
          <p className="text-gray-600">
            Review and validate AI-generated diagnoses with your expert opinion
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-warning-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-warning-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending Review</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingCount}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-success-100 rounded-lg">
                <CheckCircleIcon className="h-6 w-6 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Approved Today</p>
                <p className="text-2xl font-bold text-gray-900">{stats.approvedToday}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-alert-100 rounded-lg">
                <XCircleIcon className="h-6 w-6 text-alert-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Rejected Today</p>
                <p className="text-2xl font-bold text-gray-900">{stats.rejectedToday}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-secondary-100 rounded-lg">
                <SparklesIcon className="h-6 w-6 text-secondary-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">AI Accuracy</p>
                <p className="text-2xl font-bold text-gray-900">{stats.accuracy}%</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs and Search */}
        <Card className="mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedTab('pending')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'pending'
                    ? 'bg-warning-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Pending ({stats.pendingCount})
              </button>
              <button
                onClick={() => setSelectedTab('approved')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'approved'
                    ? 'bg-success-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Approved
              </button>
              <button
                onClick={() => setSelectedTab('rejected')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'rejected'
                    ? 'bg-alert-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Rejected
              </button>
            </div>

            <div className="w-full sm:w-64">
              <Input
                placeholder="Search diagnoses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />}
              />
            </div>
          </div>
        </Card>

        {/* Diagnoses List */}
        {loading ? (
          <Card>
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <p className="mt-4 text-gray-600">Loading diagnoses...</p>
            </div>
          </Card>
        ) : filteredDiagnoses.length === 0 ? (
          <Card>
            <div className="text-center py-12">
              <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No diagnoses found</h3>
              <p className="text-gray-600">
                {searchQuery
                  ? 'Try adjusting your search criteria'
                  : `No ${selectedTab} diagnoses at the moment`}
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredDiagnoses.map((diagnosis, index) => (
              <motion.div
                key={diagnosis.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {diagnosis.image?.patient?.first_name || 'Unknown'} {diagnosis.image?.patient?.last_name || 'Patient'}
                          </h3>
                          <p className="text-sm text-gray-600">{diagnosis.image?.patient?.email || 'No email'}</p>
                        </div>
                        <Badge variant={getSeverityBadge(diagnosis.severity)}>
                          {diagnosis.severity}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div>
                          <p className="text-sm text-gray-600">AI Diagnosis</p>
                          <p className="font-medium text-gray-900">{diagnosis.primary_diagnosis}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Confidence</p>
                          <p className="font-medium text-gray-900">
                            {(diagnosis.confidence_score * 100).toFixed(1)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Date</p>
                          <p className="font-medium text-gray-900">
                            {format(new Date(diagnosis.created_at), 'MMM dd, yyyy')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Status</p>
                          <p className="font-medium text-gray-900">{diagnosis.status.replace('_', ' ')}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<EyeIcon className="h-4 w-4" />}
                        onClick={() => setSelectedDiagnosis(diagnosis)}
                      >
                        View Details
                      </Button>
                      {selectedTab === 'pending' && (
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                          onClick={() => setSelectedDiagnosis(diagnosis)}
                        >
                          Review
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Diagnosis Detail Modal */}
      {selectedDiagnosis && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Diagnosis Details</h2>
                  <p className="text-gray-600">
                    Patient: {selectedDiagnosis.image?.patient?.first_name || 'Unknown'}{' '}
                    {selectedDiagnosis.image?.patient?.last_name || 'Patient'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedDiagnosis(null);
                    setReviewNotes('');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>

              {/* X-ray Image */}
              {selectedDiagnosis.image?.image_url && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Dental Image</h3>
                  <img
                    src={selectedDiagnosis.image.image_url}
                    alt="Dental X-ray"
                    className="w-full rounded-lg"
                  />
                </div>
              )}

              {/* AI Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Analysis</h3>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-gray-600">Primary Diagnosis</p>
                      <p className="font-medium text-gray-900">{selectedDiagnosis.primary_diagnosis}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Confidence Score</p>
                      <p className="font-medium text-gray-900">
                        {(selectedDiagnosis.confidence_score * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Severity</p>
                      <Badge variant={getSeverityBadge(selectedDiagnosis.severity)}>
                        {selectedDiagnosis.severity}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Findings</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedDiagnosis.findings}</p>
                </div>
              </div>

              {/* Recommendations */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Recommendations</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{selectedDiagnosis.recommendations}</p>
              </div>

              {/* Review Section (for pending diagnoses) */}
              {selectedTab === 'pending' && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Review</h3>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Review Notes
                    </label>
                    <textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      rows={4}
                      placeholder="Add your professional review notes..."
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="primary"
                      leftIcon={<CheckCircleIcon className="h-5 w-5" />}
                      onClick={() => handleReview(selectedDiagnosis.id, 'CONFIRMED')}
                      disabled={submitting}
                      className="flex-1"
                    >
                      {submitting ? 'Approving...' : 'Approve Diagnosis'}
                    </Button>
                    <Button
                      variant="outline"
                      leftIcon={<XCircleIcon className="h-5 w-5" />}
                      onClick={() => handleReview(selectedDiagnosis.id, 'REJECTED')}
                      disabled={submitting}
                      className="flex-1 border-alert-600 text-alert-600 hover:bg-alert-50"
                    >
                      {submitting ? 'Rejecting...' : 'Reject Diagnosis'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Review History (for approved/rejected diagnoses) */}
              {selectedTab !== 'pending' && selectedDiagnosis.review_notes && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Review History</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">
                      Reviewed on: {selectedDiagnosis.reviewed_at ? format(new Date(selectedDiagnosis.reviewed_at), 'MMM dd, yyyy HH:mm') : 'N/A'}
                    </p>
                    <p className="text-gray-700">{selectedDiagnosis.review_notes}</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AIVerification;
