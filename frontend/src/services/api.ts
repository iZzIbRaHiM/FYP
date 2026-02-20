import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import SecureTokenManager from '../utils/tokenManager';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      // Let axios set Content-Type automatically based on payload (JSON vs FormData)
      // headers: {
      //   'Content-Type': 'application/json',
      // },
    });

    // Add request interceptor to include auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = SecureTokenManager.getAccessToken();
        if (token && SecureTokenManager.isValidTokenFormat(token)) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor to handle token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Handle 401 errors (unauthorized)
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = SecureTokenManager.getRefreshToken();
            if (refreshToken && SecureTokenManager.isValidTokenFormat(refreshToken)) {
              const response = await axios.post(`${API_URL}/accounts/token/refresh/`, {
                refresh: refreshToken,
              });

              const { access } = response.data;
              
              // Validate new token
              if (!access || !SecureTokenManager.isValidTokenFormat(access)) {
                throw new Error('Invalid token received');
              }

              // Update token with new expiration
              SecureTokenManager.updateTokenExpiration(access);

              // Retry original request with new token
              originalRequest.headers.Authorization = `Bearer ${access}`;
              return this.api(originalRequest);
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Clear all tokens and redirect to login
            SecureTokenManager.clearTokens();
            window.location.href = '/login?session=expired';
            return Promise.reject(refreshError);
          }
        }

        // Handle other errors
        return Promise.reject(error);
      }
    );
  }

  // Generic HTTP methods
  async get<T = any>(url: string, config?: AxiosRequestConfig) {
    const response = await this.api.get<T>(url, config);
    return response.data;
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.post<T>(url, data, config);
    return response.data;
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.put<T>(url, data, config);
    return response.data;
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.api.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig) {
    const response = await this.api.delete<T>(url, config);
    return response.data;
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const response = await this.api.post('/accounts/login/', { email, password });
    return response.data;
  }

  async register(data: any) {
    const response = await this.api.post('/accounts/register/', data);
    return response.data;
  }

  async logout() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      await this.api.post('/accounts/logout/', { refresh: refreshToken });
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  async getCurrentUser() {
    const response = await this.api.get('/accounts/me/');
    return response.data;
  }

  async updateProfile(data: any) {
    const response = await this.api.patch('/accounts/profile/', data);
    return response.data;
  }

  // Image endpoints
  async uploadImage(file: File, metadata: any = {}) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('filename', file.name);
    formData.append('file_size', file.size.toString());
    formData.append('image_type', metadata.image_type || 'xray');
    
    if (metadata.tooth_region) {
      formData.append('tooth_region', metadata.tooth_region);
    }
    if (metadata.description || metadata.notes) {
      formData.append('metadata', JSON.stringify({ 
        description: metadata.description || metadata.notes,
        ...metadata 
      }));
    }

    // Let the browser set the correct multipart boundary automatically
    const response = await this.api.post('/images/upload/', formData);
    return response.data;
  }

  async getImages(params?: any) {
    const response = await this.api.get('/images/', { params });
    return response.data;
  }

  async getImage(id: string) {
    const response = await this.api.get(`/images/${id}/`);
    return response.data;
  }

  async deleteImage(id: string) {
    const response = await this.api.delete(`/images/${id}/`);
    return response.data;
  }

  // Diagnosis endpoints
  async getDiagnoses(params?: any) {
    const response = await this.api.get('/diagnoses/', { params });
    return response.data;
  }

  async getDiagnosis(id: string) {
    const response = await this.api.get(`/diagnoses/${id}/`);
    return response.data;
  }

  async requestDiagnosis(imageId: number) {
    // Placeholder - backend currently auto-triggers on upload
    const response = await this.api.post('/diagnoses/', {
      dental_image: imageId,
    });
    return response.data;
  }

  async confirmDiagnosis(id: string, data: any) {
    const response = await this.api.put(`/diagnoses/${id}/review/`, { status: 'CONFIRMED', ...data });
    return response.data;
  }

  async rejectDiagnosis(id: string, data: any) {
    const response = await this.api.put(`/diagnoses/${id}/review/`, { status: 'REJECTED', ...data });
    return response.data;
  }

  // Appointment endpoints
  async getAppointments(params?: any) {
    const response = await this.api.get('/appointments/appointments/', { params });
    return response.data;
  }

  async getAppointment(id: string) {
    const response = await this.api.get(`/appointments/appointments/${id}/`);
    return response.data;
  }

  async createAppointment(data: any) {
    const response = await this.api.post('/appointments/appointments/', data);
    return response.data;
  }

  // Messaging helpers
  async getConversations(params?: any) {
    const response = await this.api.get('/messaging/conversations/', { params });
    return response.data;
  }

  async archiveConversation(conversationId: string) {
    const response = await this.api.post(`/messaging/conversations/${conversationId}/archive/`);
    return response.data;
  }

  async unarchiveConversation(conversationId: string) {
    const response = await this.api.post(`/messaging/conversations/${conversationId}/unarchive/`);
    return response.data;
  }

  async getTypingIndicators(conversationId: string) {
    const response = await this.api.get(`/messaging/conversations/${conversationId}/typing/`);
    return response.data;
  }

  async setTypingStatus(conversationId: string, isTyping: boolean) {
    const response = await this.api.post(`/messaging/conversations/${conversationId}/typing/`, { is_typing: isTyping });
    return response.data;
  }

  // Messaging: send message with optional attachments
  async sendMessage(conversationId: string, content: string, files?: File[]) {
    const form = new FormData();
    form.append('conversation', conversationId);
    form.append('content', content);
    if (files && files.length) {
      for (const f of files) form.append('attachments', f);
    }
    // Do not set Content-Type manually; let axios/browser set boundary
    const response = await this.api.post('/messaging/messages/', form);
    return response.data;
  }

  // Feedback endpoints
  async getFeedback(params?: any) {
    const response = await this.api.get('/feedback/feedback/', { params });
    return response.data;
  }

  async createFeedback(data: any) {
    const response = await this.api.post('/feedback/feedback/', data);
    return response.data;
  }

  async getFeedbackStatistics() {
    const response = await this.api.get('/feedback/feedback/statistics/');
    return response.data;
  }

  // Report endpoints
  async getReports(params?: any) {
    const response = await this.api.get('/reports/diagnostic-reports/', { params });
    return response.data;
  }

  async getReport(id: string) {
    const response = await this.api.get(`/reports/diagnostic-reports/${id}/`);
    return response.data;
  }

  async createReport(data: any) {
    const response = await this.api.post('/reports/diagnostic-reports/', data);
    return response.data;
  }

  async finalizeReport(id: string) {
    const response = await this.api.post(`/reports/diagnostic-reports/${id}/finalize/`);
    return response.data;
  }

  async generatePDF(id: string) {
    const response = await this.api.post(`/reports/diagnostic-reports/${id}/generate_pdf/`);
    return response.data;
  }

  // Generic request method
  async request(config: AxiosRequestConfig) {
    const response = await this.api.request(config);
    return response.data;
  }
}

const apiService = new ApiService();
export default apiService;
