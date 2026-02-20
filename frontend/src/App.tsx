/**
 * Main App Component - BITE AI Platform
 * Handles routing, authentication, and global providers
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import useThemeStore from './store/themeStore';
import routes from './config/routes';
import SecureTokenManager from './utils/tokenManager';

// Layouts
// Header is included in individual layouts (PublicLayout and DashboardLayout)

// Public Pages
import LandingPage from './pages/public/LandingPage';
import About from './pages/public/About';
import Contact from './pages/public/Contact';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import Signup from './pages/auth/Signup';

// Patient Pages
import PatientDashboard from './pages/patient/Dashboard';
import UploadImage from './pages/patient/UploadImage';
import DiagnosisResults from './pages/patient/DiagnosisResults';
import AIDiagnosticResults from './pages/patient/AIDiagnosticResults'; // M8
import Reports from './pages/patient/Reports';
import Appointments from './pages/patient/Appointments';
import Feedback from './pages/patient/Feedback';
import PatientMessaging from './pages/patient/Messaging';
import MedicalHistory from './pages/patient/MedicalHistory';
import PatientProfile from './pages/patient/Profile';
import PatientSettings from './pages/patient/Settings';
import ImageQualityCheck from './pages/patient/ImageQualityCheck';
import HeatmapViewer from './pages/patient/HeatmapViewer';
import AppointmentDetails from './pages/patient/AppointmentDetails';
import ImageQualityValidation from './pages/patient/ImageQualityValidation';
import ImagePreprocessingConfirmation from './pages/patient/ImagePreprocessingConfirmation';
import AIProcessingScreen from './pages/patient/AIProcessingScreen'; // M7
import ImageComparison from './pages/patient/ImageComparison';
import ConditionProgressionTimeline from './pages/patient/ConditionProgressionTimeline';
import ConfidenceScoreVisualization from './pages/patient/ConfidenceScoreVisualization';

// Dentist Pages
import DentistDashboard from './pages/dentist/Dashboard';
import DentistMessaging from './pages/dentist/Messaging';
import DentistPatientRecords from './pages/dentist/PatientRecords';
import DentistAIVerification from './pages/dentist/AIVerification';
import DentistSchedule from './pages/dentist/Schedule';
import DentistSettings from './pages/dentist/Settings';
import DentistProfile from './pages/dentist/Profile';
import ConsultationNotes from './pages/dentist/ConsultationNotes';
import PatientHistoryOverview from './pages/dentist/PatientHistoryOverview';
import DiagnosticReportGeneration from './pages/dentist/DiagnosticReportGeneration';
import DentistPerformanceReport from './pages/dentist/PerformanceReport';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import Analytics from './pages/admin/Analytics';
import AuditLogs from './pages/admin/AuditLogs';
import Settings from './pages/admin/Settings';
import AIPerformance from './pages/admin/AIPerformance';
import SystemStatus from './pages/admin/SystemStatus';
import ImageReviews from './pages/admin/ImageReviews';
import DiagnosisReviews from './pages/admin/DiagnosisReviews';
import BadPicsReview from './pages/admin/BadPicsReview';
import SentimentAnalysisDashboard from './pages/admin/SentimentAnalysisDashboard';

// Shared Pages
import Notifications from './pages/shared/Notifications';

// Security Components
import SessionMonitor from './components/security/SessionMonitor';

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Protected Route Component with Enhanced Security
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string | string[];
  requireVerification?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requiredRole, 
  requireVerification = false 
}) => {
  const { user, isAuthenticated, loadUser } = useAuthStore();

  // Check if user is authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to={routes.public.login} replace />;
  }

  // Check if user account is verified (if required)
  if (requireVerification && !user.is_verified) {
    return <Navigate to="/verify-email" replace />;
  }

  // Check role-based access
  if (requiredRole) {
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const userRole = user.role?.toLowerCase();
    
    if (!userRole || !allowedRoles.some(role => role.toLowerCase() === userRole)) {
      // Redirect to appropriate dashboard based on user's actual role
      const redirectPath = 
        userRole === 'patient' ? routes.patient.dashboard :
        userRole === 'dentist' ? routes.dentist.dashboard :
        userRole === 'admin' ? routes.admin.dashboard :
        routes.public.home;
      
      return <Navigate to={redirectPath} replace />;
    }
  }

  return <>{children}</>;
};

// Public Route (redirect if authenticated)
interface PublicRouteProps {
  children: React.ReactNode;
  allowAuthenticated?: boolean;
}

const PublicRoute: React.FC<PublicRouteProps> = ({ children, allowAuthenticated = false }) => {
  const { user, isAuthenticated } = useAuthStore();

  // If user is authenticated and this route doesn't allow authenticated users
  if (isAuthenticated && user?.role && !allowAuthenticated) {
    const role = user.role.toLowerCase();
    const dashboardRoute = 
      role === 'patient' ? routes.patient.dashboard :
      role === 'dentist' ? routes.dentist.dashboard :
      role === 'admin' ? routes.admin.dashboard :
      routes.public.home;
    
    return <Navigate to={dashboardRoute} replace />;
  }

  return <>{children}</>;
};

function App() {
  const { loadUser, user, isAuthenticated } = useAuthStore();
  const { initializeTheme } = useThemeStore();

  // Initialize theme on mount
  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  // Initialize authentication state on app start
  useEffect(() => {
    const initializeAuth = async () => {
      // Check if we have valid tokens
      if (SecureTokenManager.isSessionValid()) {
        // Try to load user data if we don't have it
        if (!user || !user.role) {
          try {
            await loadUser();
          } catch (error) {
            console.error('Failed to initialize user session:', error);
            // Clear invalid session
            SecureTokenManager.clearTokens();
          }
        }
      } else {
        // Clear any invalid tokens
        SecureTokenManager.clearTokens();
      }
    };

    initializeAuth();
  }, [loadUser, user]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SessionMonitor>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-800 dark:bg-gray-900 transition-colors duration-200">
          <Routes>
            {/* Root redirect to landing page */}
            <Route 
              path="/" 
              element={
                <PublicRoute allowAuthenticated={true}>
                  <LandingPage />
                </PublicRoute>
              } 
            />
            
            {/* Public Routes - Always accessible */}
            <Route 
              path={routes.public.home} 
              element={
                <PublicRoute allowAuthenticated={true}>
                  <LandingPage />
                </PublicRoute>
              } 
            />
            <Route 
              path={routes.public.about} 
              element={
                <PublicRoute allowAuthenticated={true}>
                  <About />
                </PublicRoute>
              } 
            />
            <Route 
              path={routes.public.contact} 
              element={
                <PublicRoute allowAuthenticated={true}>
                  <Contact />
                </PublicRoute>
              } 
            />
            
            {/* Authentication Routes - Redirect if already logged in */}
            <Route 
              path={routes.public.login} 
              element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              } 
            />

            <Route 
              path={routes.public.signup} 
              element={
                <PublicRoute>
                  <Signup />
                </PublicRoute>
              } 
            />

            {/* Patient Routes */}
            <Route 
              path={routes.patient.dashboard} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <PatientDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.uploadImage} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <UploadImage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.diagnosisResults} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <DiagnosisResults />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/ai-diagnostic-results/:id" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <AIDiagnosticResults />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.reports} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <Reports />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.appointments} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <Appointments />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.feedback} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <Feedback />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.messaging} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <PatientMessaging />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.medicalHistory} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <MedicalHistory />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.profile} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <PatientProfile />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.patient.settings} 
              element={
                <ProtectedRoute requiredRole="patient">
                  <PatientSettings />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/image-quality/:imageId" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ImageQualityCheck />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/heatmap/:id" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <HeatmapViewer />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/confidence/:id" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ConfidenceScoreVisualization />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/appointment/:id" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <AppointmentDetails />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/image-validation" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ImageQualityValidation />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/preprocessing" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ImagePreprocessingConfirmation />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/ai-processing" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <AIProcessingScreen />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/image-comparison/:diagnosisId" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ImageComparison />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/patient/condition-timeline/:patientId" 
              element={
                <ProtectedRoute requiredRole="patient">
                  <ConditionProgressionTimeline />
                </ProtectedRoute>
              } 
            />

            {/* Dentist Routes */}
            <Route 
              path={routes.dentist.dashboard} 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.dentist.messaging} 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistMessaging />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/patients" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistPatientRecords />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/patient-history/:patientId" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <PatientHistoryOverview />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/verification" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistAIVerification />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/verification/:id" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistAIVerification />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/schedule" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistSchedule />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.dentist.profile} 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistProfile />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/settings" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistSettings />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/consultation-notes/:appointmentId" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <ConsultationNotes />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/diagnostic-report/:diagnosisId" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DiagnosticReportGeneration />
                </ProtectedRoute>
              } 
            />
            {/* Dentist Module 3 Routes (M12-M16) */}
            <Route 
              path="/dentist/heatmap/:id" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <HeatmapViewer />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/confidence/:id" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <ConfidenceScoreVisualization />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/image-comparison/:diagnosisId" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <ImageComparison />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/condition-timeline/:patientId" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <ConditionProgressionTimeline />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dentist/performance-report" 
              element={
                <ProtectedRoute requiredRole="dentist">
                  <DentistPerformanceReport />
                </ProtectedRoute>
              } 
            />

            {/* Admin Routes */}
            <Route 
              path={routes.admin.dashboard} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.users} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <UserManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.analytics} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <Analytics />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.auditLogs} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <AuditLogs />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.settings} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <Settings />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.aiPerformance} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <AIPerformance />
                </ProtectedRoute>
              } 
            />
            {/* Admin Module 3 Routes (M12-M16) */}
            <Route 
              path="/admin/heatmap/:id" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <HeatmapViewer />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/confidence/:id" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <ConfidenceScoreVisualization />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/image-comparison/:diagnosisId" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <ImageComparison />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/condition-timeline/:patientId" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <ConditionProgressionTimeline />
                </ProtectedRoute>
              } 
            />
            {/* Admin M21 Route */}
            <Route 
              path="/admin/consultation-notes/:appointmentId" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <ConsultationNotes />
                </ProtectedRoute>
              } 
            />
            <Route 
              path={routes.admin.systemStatus} 
              element={
                <ProtectedRoute requiredRole="admin">
                  <SystemStatus />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/image-reviews" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <ImageReviews />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/diagnosis-reviews" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <DiagnosisReviews />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/bad-pics-review" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <BadPicsReview />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/sentiment-analysis" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <SentimentAnalysisDashboard />
                </ProtectedRoute>
              } 
            />

            {/* Shared Routes */}
            <Route 
              path={routes.shared.notifications} 
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              } 
            />

            {/* 404 */}
            <Route 
              path="*" 
              element={
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center">
                    <h1 className="text-6xl font-bold text-gray-900 dark:text-white mb-4">404</h1>
                    <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">Page not found</p>
                  </div>
                </div>
              } 
            />
          </Routes>

          {/* Global Toast Notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#fff',
                color: '#374151',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                borderRadius: '0.75rem',
                padding: '1rem',
              },
            }}
          />
          </div>
        </SessionMonitor>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

