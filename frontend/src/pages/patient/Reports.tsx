import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Table } from '../../components/common/Table';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { DocumentTextIcon, ArrowDownTrayIcon, EyeIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import api from '../../services/api';

const Reports: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await api.get('/diagnoses/', {
        params: { page: currentPage, page_size: itemsPerPage },
      });
      const list = Array.isArray(response) ? response : (response.results || []);
      setReports(list);
      setTotalPages(Math.ceil((response.count || list.length) / itemsPerPage) || 1);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: any; label: string }> = {
      PENDING_REVIEW: { variant: 'warning', label: 'Pending Review' },
      REVIEWED: { variant: 'info', label: 'Reviewed' },
      CONFIRMED: { variant: 'success', label: 'Validated' },
      REJECTED: { variant: 'error', label: 'Rejected' },
    };
    const config = statusMap[status] || { variant: 'neutral', label: status || 'Unknown' };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const columns = [
    {
      key: 'id',
      header: 'Report ID',
      render: (report: any) => (
        <span className="font-mono text-sm">#{String(report.id).padStart(6, '0')}</span>
      ),
    },
    {
      key: 'primary_diagnosis',
      header: 'Diagnosis',
      render: (report: any) => (
        <span className="text-gray-900 dark:text-white">
          {(report.primary_diagnosis || 'Pending analysis').substring(0, 50)}
          {(report.primary_diagnosis?.length || 0) > 50 ? '...' : ''}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (report: any) => (
        <span className="text-gray-600 dark:text-gray-300">
          {format(new Date(report.created_at), 'MMM dd, yyyy')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (report: any) => getStatusBadge(report.status),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right' as const,
      render: (report: any) => (
        <div className="flex justify-end space-x-2">
          <Link to={`/patient/diagnosis/${report.id}`}>
            <Button variant="outline" size="sm">
              <EyeIcon className="h-4 w-4 mr-1" />
              View
            </Button>
          </Link>
          {report.status === 'CONFIRMED' && (
            <Button variant="outline" size="sm">
              <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
              Download
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout role="patient">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Reports</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">View all your diagnostic reports</p>
          </div>
          <Link to="/patient/upload">
            <Button>Upload New Image</Button>
          </Link>
        </div>

        {/* Reports Table */}
        <Card>
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
              <p className="mt-2 text-gray-500 dark:text-gray-400">Loading reports...</p>
            </div>
          ) : reports.length > 0 ? (
            <>
              <Table
                columns={columns}
                data={reports}
                keyExtractor={(report) => report.id}
              />
              <div className="mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={reports.length * totalPages}
                  itemsPerPage={itemsPerPage}
                />
              </div>
            </>
          ) : (
            <EmptyState
              icon={<DocumentTextIcon className="h-16 w-16 text-gray-300" />}
              title="No Reports Yet"
              description="Upload your first dental X-ray to get started with AI-powered diagnostics"
              action={{
                label: 'Upload Image',
                onClick: () => window.location.href = '/patient/upload',
              }}
            />
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Reports;

