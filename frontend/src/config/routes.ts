/**
 * BITE AI Platform - Route Configuration
 * Defines all routes for the application
 */

export const routes = {
  // Public Routes
  public: {
    home: '/',
    about: '/about',
    contact: '/contact',
    login: '/login',
    signup: '/signup',
    passwordReset: '/password-reset',
    passwordResetConfirm: '/password-reset-confirm/:uid/:token',
  },

  // Patient Routes
  patient: {
    dashboard: '/patient/dashboard',
    uploadImage: '/patient/upload',
    diagnosisResults: '/patient/diagnosis/:id',
    reports: '/patient/reports',
    reportView: '/patient/reports/:id',
    bookAppointment: '/patient/book-appointment',
    appointments: '/patient/appointments',
    feedback: '/patient/feedback',
    messaging: '/patient/messaging',
    medicalHistory: '/patient/medical-history',
    profile: '/patient/profile',
    settings: '/patient/settings',
  },

  // Dentist Routes
  dentist: {
    dashboard: '/dentist/dashboard',
    patients: '/dentist/patients',
    patientRecord: '/dentist/patients/:id',
    verification: '/dentist/verification/:diagnosisId',
    generateReport: '/dentist/reports/generate',
    reports: '/dentist/reports',
    schedule: '/dentist/schedule',
    appointments: '/dentist/appointments',
    messaging: '/dentist/messaging',
    profile: '/dentist/profile',
    settings: '/dentist/settings',
  },

  // Admin Routes
  admin: {
    dashboard: '/admin/dashboard',
    users: '/admin/users',
    userDetail: '/admin/users/:id',
    analytics: '/admin/analytics',
    aiPerformance: '/admin/ai-performance',
    auditLogs: '/admin/audit-logs',
    systemStatus: '/admin/system-status',
    settings: '/admin/settings',
  },

  // Shared Routes
  shared: {
    notifications: '/notifications',
    messages: '/messages',
    messageThread: '/messages/:id',
    help: '/help',
    support: '/support',
  },

  // AI Visualization
  ai: {
    heatmap: '/ai/heatmap/:diagnosisId',
    insights: '/ai/insights/:diagnosisId',
    exportReport: '/ai/export/:reportId',
  },
} as const;

/**
 * Role-based route prefixes
 */
export const roleRoutes = {
  patient: '/patient',
  dentist: '/dentist',
  admin: '/admin',
} as const;

/**
 * Check if a route requires authentication
 */
export const requiresAuth = (path: string): boolean => {
  const publicPaths = Object.values(routes.public);
  return !publicPaths.some(publicPath => 
    typeof publicPath === 'string' && path.startsWith(publicPath.split('/')[1] || '')
  );
};

/**
 * Get dashboard route based on user role
 */
export const getDashboardRoute = (role: string): string => {
  switch (role.toLowerCase()) {
    case 'patient':
      return routes.patient.dashboard;
    case 'dentist':
      return routes.dentist.dashboard;
    case 'admin':
      return routes.admin.dashboard;
    default:
      return routes.public.home;
  }
};

/**
 * Check if user has access to route based on role
 */
export const hasRouteAccess = (path: string, userRole: string): boolean => {
  const role = userRole.toLowerCase();
  
  // Public routes are accessible to everyone
  if (Object.values(routes.public).some(route => 
    typeof route === 'string' && path.startsWith(route.split(':')[0])
  )) {
    return true;
  }

  // Check role-specific access
  if (path.startsWith('/patient') && role === 'patient') return true;
  if (path.startsWith('/dentist') && role === 'dentist') return true;
  if (path.startsWith('/admin') && role === 'admin') return true;

  // Shared routes accessible to authenticated users
  if (Object.values(routes.shared).some(route => 
    typeof route === 'string' && path.startsWith(route.split(':')[0])
  )) {
    return true;
  }

  return false;
};

export default routes;
