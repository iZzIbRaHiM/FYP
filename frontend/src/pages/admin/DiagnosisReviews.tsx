import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Table } from '../../components/common/Table';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface DiagnosisItem {
  id: string;
  image?: any;
  primary_diagnosis?: string;
  severity?: string;
  confidence_score?: number;
  status?: string;
  created_at?: string;
}

const DiagnosisReviews: React.FC = () => {
  const [data, setData] = useState<DiagnosisItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('PENDING_REVIEW');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, [status]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (status) params.status = status;
      const res = await api.get('/diagnoses/', { params });
      const results = res.results || res;
      setData(results);
    } catch (e) {
      toast.error('Failed to load diagnoses');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'primary_diagnosis', header: 'Diagnosis' },
    { key: 'severity', header: 'Severity' },
    { key: 'confidence_score', header: 'Confidence', render: (d: DiagnosisItem) => `${Math.round((d.confidence_score || 0) * 100) / 100}%` },
    { key: 'status', header: 'Status' },
    { key: 'created_at', header: 'Created' },
    { key: 'actions', header: 'Actions', render: (d: DiagnosisItem) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="primary" onClick={() => handleApprove(d)}>Approve</Button>
        <Button size="sm" variant="danger" onClick={() => handleReject(d)}>Reject</Button>
      </div>
    ), align: 'right' as const },
  ];

  const handleApprove = async (item: DiagnosisItem) => {
    try {
      await api.patch(`/diagnoses/${item.id}/review/`, { status: 'CONFIRMED', review_notes: 'Approved by admin' });
      toast.success('Diagnosis approved');
      fetchData();
    } catch (e) {
      toast.error('Failed to approve');
    }
  };

  const handleReject = async (item: DiagnosisItem) => {
    try {
      await api.patch(`/diagnoses/${item.id}/review/`, { status: 'REJECTED', review_notes: 'Rejected by admin' });
      toast.success('Diagnosis rejected');
      fetchData();
    } catch (e) {
      toast.error('Failed to reject');
    }
  };

  const filtered = data.filter(d =>
    [d.primary_diagnosis, d.status, d.severity].some(v => (v || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Diagnosis Reviews</h1>
            <p className="text-gray-600 dark:text-gray-300">Review, approve, or reject diagnoses</p>
          </div>
          <div className="flex gap-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded border dark:bg-gray-700">
              <option value="">All</option>
              <option value="PENDING_REVIEW">Pending</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <Card>
          <Table columns={columns} data={filtered} keyExtractor={(i) => i.id} loading={loading} />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default DiagnosisReviews;
