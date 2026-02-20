/**
 * Patient Records Page (Dentist) - BITE AI Platform
 * View and manage all patient records, search patients, view detailed histories
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  CalendarIcon,
  DocumentTextIcon,
  EyeIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import api from '../../services/api';

interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  is_active: boolean;
  role: string;
  created_at: string;
}

const PatientRecords: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);

  useEffect(() => {
    fetchPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await api.get('/accounts/users/', {
        params: { role: 'patient' }
      });
      setPatients(response.results || response.data || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      setPatients([]);
    }
  };

  const filteredPatients = patients.filter((patient) => {
    const matchesSearch =
      patient.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone?.includes(searchQuery);

    const matchesFilter =
      filterStatus === 'all' || 
      (filterStatus === 'active' && patient.is_active) ||
      (filterStatus === 'inactive' && !patient.is_active);

    return matchesSearch && matchesFilter;
  });

  // Stats for display
  const activePatients = patients.filter(p => p.is_active).length;
  const pendingPatients = patients.filter(p => !p.is_active).length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Patient Records</h1>
          <p className="text-gray-600 dark:text-gray-300">
            View and manage all patient records and medical histories
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<MagnifyingGlassIcon className="h-5 w-5" />}
                />
              </div>

              {/* Filter Button */}
              <Button
                variant={showFilters ? 'primary' : 'outline'}
                onClick={() => setShowFilters(!showFilters)}
                leftIcon={<FunnelIcon className="h-5 w-5" />}
              >
                Filters
              </Button>
            </div>

            {/* Filter Options */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-4 border-t"
              >
                <div className="flex flex-wrap gap-2">
                  <span className="text-sm font-medium text-gray-700 mr-2">Status:</span>
                  {['all', 'active', 'inactive', 'pending'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        filterStatus === status
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary-100 rounded-lg">
                <UserIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Total Patients</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{patients.length}</p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-success-100 rounded-lg">
                <UserIcon className="h-6 w-6 text-success-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Active Patients</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {activePatients}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-warning-100 rounded-lg">
                <CalendarIcon className="h-6 w-6 text-warning-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Inactive Patients</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {pendingPatients}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-secondary-100 rounded-lg">
                <DocumentTextIcon className="h-6 w-6 text-secondary-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Total Records</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {patients.length}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Patient List */}
        <Card>
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              All Patients ({filteredPatients.length})
            </h2>

            {filteredPatients.length === 0 ? (
              <div className="text-center py-12">
                <UserIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-300">No patients found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPatients.map((patient) => (
                  <motion.div
                    key={patient.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        {/* Avatar */}
                        <div className="h-12 w-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-semibold">
                          {patient.first_name.charAt(0)}{patient.last_name.charAt(0)}
                        </div>

                        {/* Patient Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {patient.first_name} {patient.last_name}
                            </h3>
                            <Badge variant={patient.is_active ? 'success' : 'neutral'}>
                              {patient.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <div className="flex items-center gap-1">
                              <EnvelopeIcon className="h-4 w-4" />
                              <span>{patient.email}</span>
                            </div>
                            {patient.phone && (
                              <div className="flex items-center gap-1">
                                <PhoneIcon className="h-4 w-4" />
                                <span>{patient.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<EyeIcon className="h-4 w-4" />}
                        >
                          View Details
                        </Button>
                        <button className="p-2 text-gray-400 hover:text-gray-600 dark:text-gray-300">
                          <ChevronRightIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default PatientRecords;

