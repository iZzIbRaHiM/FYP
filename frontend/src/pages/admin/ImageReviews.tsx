import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Table } from '../../components/common/Table';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface ImageItem {
  id: string;
  filename?: string;
  image?: string;
  image_type?: string;
  tooth_number?: string;
  status?: string;
  uploaded_at?: string;
  uploaded_by_name?: string;
  patient_name?: string;
}

const ImageReviews: React.FC = () => {
  const [data, setData] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    fetchData();
  }, [status]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (status !== 'all') params.status = status;
      const res = await api.get('/images/', { params });
      const results = res.results || res;
      setData(results);
    } catch (e) {
      toast.error('Failed to load images');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'filename', header: 'Image', render: (i: ImageItem) => (
      <div className="flex items-center gap-3">
        {i.image && <img src={i.image} alt={i.filename} className="h-12 w-12 rounded object-cover" />}
        <div>
          <div className="font-medium">{i.filename || i.id}</div>
          <div className="text-xs text-gray-500">{i.image_type}</div>
        </div>
      </div>
    )},
    { key: 'patient_name', header: 'Patient' },
    { key: 'uploaded_by_name', header: 'Uploaded By' },
    { key: 'status', header: 'Status' },
    { key: 'uploaded_at', header: 'Uploaded' },
    { key: 'actions', header: 'Actions', render: (i: ImageItem) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={() => handleEdit(i)}>Edit</Button>
        <Button size="sm" variant="danger" onClick={() => handleDelete(i)}>Delete</Button>
      </div>
    ), align: 'right' as const },
  ];

  const handleEdit = async (item: ImageItem) => {
    toast('Open edit modal here to update metadata (type, tooth number, notes)');
  };

  const handleDelete = async (item: ImageItem) => {
    if (!window.confirm('Delete this image?')) return;
    try {
      await api.delete(`/images/${item.id}/`);
      toast.success('Image deleted');
      fetchData();
    } catch (e) {
      toast.error('Failed to delete image');
    }
  };

  const filtered = data.filter(i =>
    [i.filename, i.patient_name, i.uploaded_by_name].some(v => (v || '').toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Image Reviews</h1>
            <p className="text-gray-600 dark:text-gray-300">Review and edit uploaded images</p>
          </div>
          <div className="flex gap-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded border dark:bg-gray-700">
              <option value="all">All</option>
              <option value="uploaded">Uploaded</option>
              <option value="processing">Processing</option>
              <option value="processed">Processed</option>
              <option value="failed">Failed</option>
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

export default ImageReviews;
