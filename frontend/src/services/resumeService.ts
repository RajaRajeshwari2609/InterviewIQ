import { apiRequest } from './apiClient';
import { Resume } from '../types';

export const resumeService = {
  list() {
    return apiRequest<Resume[]>('/resumes');
  },

  get(id: number) {
    return apiRequest<Resume>(`/resumes/${id}`);
  },

  upload(file: File, targetRole?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (targetRole) {
      formData.append('target_role', targetRole);
    }
    return apiRequest<Resume>('/resumes/upload', {
      method: 'POST',
      body: formData,
    });
  },

  analyze(id: number, targetRole?: string) {
    return apiRequest<Resume>(`/resumes/${id}/analyze`, {
      method: 'POST',
      body: JSON.stringify({ target_role: targetRole || null }),
      timeoutMs: 90000,
    });
  },

  remove(id: number) {
    return apiRequest<{ message: string }>(`/resumes/${id}`, {
      method: 'DELETE',
    });
  },
};
