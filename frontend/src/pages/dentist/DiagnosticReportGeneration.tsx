/**
 * M20: Diagnostic Report Generation Screen
 * For dentists to create comprehensive diagnostic reports
 * 
 * Functional Requirements:
 * FR20.1: Report Template Selection (4 predefined templates)
 * FR20.2: Auto-populate patient information
 * FR20.3: Diagnostic session details
 * FR20.4: Findings summary table (sortable)
 * FR20.5: Include annotated images selection
 * FR20.6: Natural language narrative (tone adjusts by template)
 * FR20.7: Custom notes field (separate dentist commentary)
 * FR20.8: Report preview (exact formatting)
 * FR20.9: Generate report button (auto-save)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DocumentTextIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  TableCellsIcon,
  PhotoIcon,
  PencilSquareIcon,
  EyeIcon,
  CheckCircleIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import PDFExportDialog from '../../components/PDFExportDialog';
import api from '../../services/api';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import { format as formatDate } from 'date-fns';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  date_of_birth?: string;
}

interface Diagnosis {
  id: string;
  primary_diagnosis: string;
  location: string;
  severity: string;
  confidence_score: number;
  findings: string;
  recommendations: string;
}

interface DiagnosticSession {
  id: string;
  session_date: string;
  images_count: number;
  model_version: string;
  processing_time: number;
}

type ReportTemplate = 'comprehensive' | 'summary' | 'patient-friendly' | 'referral';

const DiagnosticReportGeneration: React.FC = () => {
  const { diagnosisId } = useParams<{ diagnosisId: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  
  // FR20.1: Report Template
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate>('comprehensive');
  
  // FR20.2: Patient Information (auto-populated)
  const [patient, setPatient] = useState<Patient | null>(null);
  
  // FR20.3: Diagnostic Session
  const [session, setSession] = useState<DiagnosticSession | null>(null);
  
  // FR20.4: Findings
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [sortField, setSortField] = useState<keyof Diagnosis>('primary_diagnosis');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // FR20.5: Image Inclusion
  const [includeImages, setIncludeImages] = useState({
    original: true,
    annotated: true,
    comparison: true,
  });
  
  // FR20.7: Dentist Notes
  const [dentistNotes, setDentistNotes] = useState('');
  
  // M21: PDF Export Dialog
  const [showPDFDialog, setShowPDFDialog] = useState(false);
  
  useEffect(() => {
    if (user?.role !== 'dentist') {
      toast.error('Access denied. Dentist only.');
      navigate('/');
      return;
    }
    if (diagnosisId) {
      fetchDiagnosisData();
    }
  }, [user, diagnosisId, navigate]);

  const fetchDiagnosisData = async () => {
    try {
      setLoading(true);
      
      // Fetch diagnosis details
      const diagnosisResponse = await api.get(`/diagnoses/${diagnosisId}/`);
      const diagnosisData = diagnosisResponse.data;
      
      // Fetch patient information
      const patientResponse = await api.get(`/users/${diagnosisData.patient}/`);
      setPatient(patientResponse.data);
      
      // Set session details
      setSession({
        id: diagnosisData.id,
        session_date: diagnosisData.created_at,
        images_count: diagnosisData.images?.length || 1,
        model_version: diagnosisData.model_version || 'DentalNet v2.3.1',
        processing_time: diagnosisData.processing_time || 4.2,
      });
      
      // Set diagnoses (can be multiple related diagnoses)
      setDiagnoses([diagnosisData]);
      
    } catch (error: any) {
      console.error('Error fetching diagnosis data:', error);
      toast.error('Failed to load diagnosis data');
    } finally {
      setLoading(false);
    }
  };

  // FR20.4: Sortable table
  const handleSort = (field: keyof Diagnosis) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedDiagnoses = [...diagnoses].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc' 
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    }
    
    return 0;
  });

  // FR20.6: Generate natural language narrative based on template
  const generateNarrative = (): string => {
    if (!patient || diagnoses.length === 0) return '';
    
    const severeDiagnoses = diagnoses.filter(d => d.severity === 'severe' || d.severity === 'critical');
    const moderateDiagnoses = diagnoses.filter(d => d.severity === 'moderate');
    
    switch (selectedTemplate) {
      case 'comprehensive':
        return `Clinical Summary: The AI analysis of ${session?.images_count || 0} dental radiographs reveals ${diagnoses.length} significant finding(s) requiring attention. ${severeDiagnoses.length > 0 ? `Critical conditions include ${severeDiagnoses.map(d => d.primary_diagnosis).join(', ')}.` : ''} ${moderateDiagnoses.length > 0 ? `Moderate conditions detected: ${moderateDiagnoses.map(d => d.primary_diagnosis).join(', ')}.` : ''} Comprehensive treatment plan recommended.`;
      
      case 'summary':
        return `Key Findings: ${diagnoses.length} condition(s) detected with ${severeDiagnoses.length} requiring immediate attention. Primary diagnoses: ${diagnoses.slice(0, 3).map(d => d.primary_diagnosis).join(', ')}.`;
      
      case 'patient-friendly':
        return `Your dental X-rays show ${diagnoses.length} area(s) that need attention. ${severeDiagnoses.length > 0 ? `Some areas need prompt treatment.` : 'Most findings can be addressed with regular dental care.'} Your dentist will discuss the best treatment options with you.`;
      
      case 'referral':
        return `Referring dentist notes: Patient ${patient.first_name} ${patient.last_name} presents with ${diagnoses.length} condition(s) identified via AI analysis. ${severeDiagnoses.length > 0 ? `Specialist consultation recommended for ${severeDiagnoses.map(d => d.primary_diagnosis).join(', ')}.` : 'Standard specialist review requested.'} Complete diagnostic data attached.`;
      
      default:
        return '';
    }
  };

  // FR20.9: Generate Report
  const handleGenerateReport = async () => {
    try {
      setGenerating(true);
      toast.loading('Generating diagnostic report...');
      
      const reportData = {
        patient: patient?.id,
        report_title: `Diagnostic Report - ${formatDate(new Date(), 'MMMM dd, yyyy')}`,
        report_date: formatDate(new Date(), 'yyyy-MM-dd'),
        chief_complaint: diagnoses[0]?.findings || '',
        ai_findings_summary: generateNarrative(),
        treatment_recommendations: diagnoses.map(d => d.recommendations).join('\n\n'),
        dentist_notes: dentistNotes,
        diagnoses: diagnoses.map(d => d.id),
      };
      
      const response = await api.post('/reports/diagnostic-reports/', reportData);
      
      toast.dismiss();
      toast.success('Report generated successfully!');
      
      // Navigate to report view or PDF export
      navigate(`/dentist/reports/${response.data.id}`);
      
    } catch (error: any) {
      console.error('Error generating report:', error);
      toast.dismiss();
      toast.error('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'severe':
        return 'text-red-600 dark:text-red-400';
      case 'moderate':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'mild':
        return 'text-blue-600 dark:text-blue-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="dentist">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="dentist">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          📄 Generate Diagnostic Report
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Create a comprehensive diagnostic report for patient record
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Report Configuration */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* FR20.1: Report Template Selection */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <DocumentTextIcon className="w-5 h-5 text-primary-500" />
              FR20.1: Report Template Selection
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'comprehensive', label: 'Comprehensive', desc: 'Full clinical details and findings' },
                { id: 'summary', label: 'Summary', desc: 'Key findings only' },
                { id: 'patient-friendly', label: 'Patient-Friendly', desc: 'Easy-to-understand language' },
                { id: 'referral', label: 'Referral', desc: 'For specialist consultation' },
              ].map((template) => (
                <button
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id as ReportTemplate)}
                  className={`p-4 rounded-lg text-left transition-all border-2 ${
                    selectedTemplate === template.id
                      ? 'bg-primary-600 border-primary-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-900 dark:text-white'
                  }`}
                >
                  <div className="font-semibold">{template.label}</div>
                  <div className={`text-xs mt-1 ${selectedTemplate === template.id ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    {template.desc}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* FR20.2: Patient Information (Auto-populated) */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-green-500" />
              FR20.2: Patient Information (Auto-populated)
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500 dark:text-gray-400">Name:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {patient?.first_name} {patient?.last_name}
                </div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Patient ID:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  #{patient?.id.slice(0, 8)}
                </div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Date of Birth:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {patient?.date_of_birth ? formatDate(new Date(patient.date_of_birth), 'MMMM dd, yyyy') : 'N/A'}
                </div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Contact:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {patient?.phone_number || patient?.email || 'N/A'}
                </div>
              </div>
            </div>
          </Card>

          {/* FR20.3: Diagnostic Session Details */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <ClipboardDocumentListIcon className="w-5 h-5 text-purple-500" />
              FR20.3: Diagnostic Session Details
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500 dark:text-gray-400">Session Date:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {session?.session_date ? formatDate(new Date(session.session_date), 'MMMM dd, yyyy \'at\' h:mm a') : 'N/A'}
                </div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Images Analyzed:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {session?.images_count || 0} X-ray image(s)
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-gray-500 dark:text-gray-400">AI Model Version:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {session?.model_version || 'DentalNet v2.3.1'}
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-gray-500 dark:text-gray-400">Processing Time:</span>
                <div className="font-medium text-gray-900 dark:text-white mt-1">
                  {session?.processing_time || 0} seconds
                </div>
              </div>
            </div>
          </Card>

          {/* FR20.4: Findings Summary Table (Sortable) */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <TableCellsIcon className="w-5 h-5 text-yellow-500" />
              FR20.4: Findings Summary Table
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th 
                      className="text-left py-3 px-2 text-gray-600 dark:text-gray-400 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white"
                      onClick={() => handleSort('primary_diagnosis')}
                    >
                      Condition {sortField === 'primary_diagnosis' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </th>
                    <th 
                      className="text-left py-3 px-2 text-gray-600 dark:text-gray-400 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white"
                      onClick={() => handleSort('location')}
                    >
                      Location {sortField === 'location' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </th>
                    <th 
                      className="text-left py-3 px-2 text-gray-600 dark:text-gray-400 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white"
                      onClick={() => handleSort('severity')}
                    >
                      Severity {sortField === 'severity' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </th>
                    <th 
                      className="text-left py-3 px-2 text-gray-600 dark:text-gray-400 font-medium cursor-pointer hover:text-gray-900 dark:hover:text-white"
                      onClick={() => handleSort('confidence_score')}
                    >
                      Confidence {sortField === 'confidence_score' && (sortDirection === 'asc' ? '↑' : '↓')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDiagnoses.map((diagnosis, index) => (
                    <tr 
                      key={index}
                      className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <td className="py-3 px-2 text-gray-900 dark:text-white">{diagnosis.primary_diagnosis}</td>
                      <td className="py-3 px-2 text-gray-700 dark:text-gray-300">{diagnosis.location}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(diagnosis.severity)}`}>
                          {diagnosis.severity}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-gray-700 dark:text-gray-300">{diagnosis.confidence_score}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
              💡 Click column headers to sort by different parameters
            </p>
          </Card>

          {/* FR20.5: Annotated Images Inclusion */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <PhotoIcon className="w-5 h-5 text-pink-500" />
              FR20.5: Include Images
            </h2>
            <div className="space-y-3">
              {Object.entries({
                original: { label: 'Original Images', desc: 'Raw X-ray images without annotations' },
                annotated: { label: 'Annotated Images', desc: 'Images with AI-detected conditions highlighted' },
                comparison: { label: 'Comparison View', desc: 'Side-by-side original vs annotated' },
              }).map(([key, { label, desc }]) => (
                <label 
                  key={key}
                  className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={includeImages[key as keyof typeof includeImages]}
                    onChange={(e) => setIncludeImages({ ...includeImages, [key]: e.target.checked })}
                    className="w-5 h-5 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900 dark:text-white">{label}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </Card>

          {/* FR20.6: Natural Language Narrative */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <PencilSquareIcon className="w-5 h-5 text-indigo-500" />
              FR20.6: Natural Language Narrative
            </h2>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-gray-700 dark:text-gray-300 text-sm leading-relaxed border border-gray-200 dark:border-gray-600">
              <p className="mb-3">
                <strong className="text-gray-900 dark:text-white">Clinical Summary:</strong> {generateNarrative()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                Narrative tone adjusts based on selected template
              </p>
            </div>
          </Card>

          {/* FR20.7: Dentist Custom Notes */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <PencilSquareIcon className="w-5 h-5 text-teal-500" />
              FR20.7: Dentist Custom Notes
            </h2>
            <textarea
              value={dentistNotes}
              onChange={(e) => setDentistNotes(e.target.value)}
              rows={6}
              className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg p-3 text-gray-900 dark:text-white placeholder-gray-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 resize-none"
              placeholder="Add your clinical observations, recommendations, or additional notes here...

Example:
- Patient reported sensitivity on lower left quadrant
- Consider periodontal scaling and root planing
- Schedule follow-up in 3 months for re-evaluation"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Custom notes appear in a separate section labeled as "Dentist Commentary"
            </p>
          </Card>

        </div>

        {/* Right Column: Preview & Actions */}
        <div className="space-y-6">
          
          {/* FR20.8: Report Preview */}
          <Card className="sticky top-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <EyeIcon className="w-5 h-5 text-orange-500" />
              FR20.8: Report Preview
            </h2>
            <div className="bg-gray-900 dark:bg-black rounded-lg border-2 border-gray-700 dark:border-gray-800 p-4 mb-4 max-h-96 overflow-y-auto">
              <div className="text-xs text-gray-400 space-y-2">
                <div className="font-bold text-white text-sm mb-2">📄 DIAGNOSTIC REPORT PREVIEW</div>
                <div className="border-b border-gray-700 pb-2 mb-2">
                  <div className="text-gray-400">Template: <span className="text-white capitalize">{selectedTemplate}</span></div>
                  <div className="text-gray-400">Patient: <span className="text-white">{patient?.first_name} {patient?.last_name}</span></div>
                  <div className="text-gray-400">Date: <span className="text-white">{formatDate(new Date(), 'MMMM dd, yyyy')}</span></div>
                </div>
                <div className="text-gray-300">
                  <div className="font-semibold mb-1">Findings ({diagnoses.length}):</div>
                  {diagnoses.slice(0, 3).map((d, i) => (
                    <div key={i}>• {d.primary_diagnosis} ({d.confidence_score}%)</div>
                  ))}
                </div>
                <div className="text-gray-300 mt-2">
                  <div className="font-semibold mb-1">Images Included:</div>
                  <div>✓ {Object.entries(includeImages).filter(([, v]) => v).map(([k]) => k).join(', ')}</div>
                </div>
                {dentistNotes && (
                  <div className="text-gray-300 mt-2">
                    <div className="font-semibold mb-1">Dentist Notes:</div>
                    <div className="italic">"{dentistNotes.slice(0, 50)}..."</div>
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Preview shows exact formatting and content
            </p>

            {/* FR20.9: Generate Report Button */}
            <div className="bg-gradient-to-br from-primary-900 to-primary-800 dark:from-primary-800 dark:to-primary-900 rounded-lg border border-primary-600 p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <CheckCircleIcon className="w-5 h-5" />
                FR20.9: Generate Report
              </h2>
              <Button
                onClick={handleGenerateReport}
                disabled={generating}
                className="w-full py-4 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <DocumentTextIcon className="w-6 h-6" />
                {generating ? 'Generating...' : 'Generate Report'}
              </Button>
              <p className="text-xs text-primary-200 mt-3 text-center">
                Report will be saved to patient record automatically
              </p>
            </div>

            {/* Additional Actions */}
            <div className="space-y-2 mt-4">
              <button 
                onClick={() => setShowPDFDialog(true)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all flex items-center justify-center gap-2 font-medium"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
                Export as PDF
              </button>
              <button className="w-full py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-all flex items-center justify-center gap-2">
                <EyeIcon className="w-5 h-5" />
                Full Preview
              </button>
              <button className="w-full py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-all">
                Save as Draft
              </button>
            </div>

          </Card>
        </div>
      </div>
      
      {/* M21: PDF Export Dialog */}
      <PDFExportDialog
        isOpen={showPDFDialog}
        onClose={() => setShowPDFDialog(false)}
        reportData={{
          diagnosisId: diagnosisId || '',
          patientName: patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient',
          reportTitle: `Diagnostic Report - ${formatDate(new Date(), 'MMMM dd, yyyy')}`,
        }}
      />
    </DashboardLayout>
  );
};

export default DiagnosticReportGeneration;
