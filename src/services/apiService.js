import axios from 'axios';

const API_BASE_URL = '/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add response interceptor to handle rate limiting
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 429) {
      throw new Error('API rate limit exceeded. Please wait a minute and try again.');
    }
    if (error.response?.status === 500 && error.response?.data?.error?.includes('rate limit')) {
      throw new Error('API rate limit exceeded. Please wait a minute and try again.');
    }
    throw error;
  }
);

export const apiService = {
  // Upload and parse resume
  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    
    const response = await api.post('/upload-resume', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Generate interview question
  generateQuestion: async (data) => {
    const response = await api.post('/generate-question', data);
    return response.data;
  },

  // Evaluate answer
  evaluateAnswer: async (data) => {
    const response = await api.post('/evaluate-answer', data);
    return response.data;
  },

  // Generate final summary
  generateSummary: async (data) => {
    const response = await api.post('/generate-summary', data);
    return response.data;
  },

  // Bulk operations for optimized API usage
  generateBulkQuestions: async (data) => {
    const response = await api.post('/generate-bulk-questions', data);
    return response.data;
  },

  evaluateBulkAnswers: async (data) => {
    const response = await api.post('/evaluate-bulk-answers', data);
    return response.data;
  },
};

export default apiService;