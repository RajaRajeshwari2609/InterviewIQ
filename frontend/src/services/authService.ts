import { apiRequest } from './apiClient';
import { AuthResponse, User } from '../types';

export const authService = {
  register(payload: { name: string; email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me() {
    return apiRequest<User>('/auth/me');
  },

  forgotPassword(email: string) {
    return apiRequest<{ message: string; reset_token?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(payload: { token: string; new_password: string }) {
    return apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProfile(payload: { name?: string; target_role?: string; theme_preference?: 'light' | 'dark' }) {
    return apiRequest<User>('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: { current_password: string; new_password: string }) {
    return apiRequest<{ message: string }>('/users/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteUserData() {
    return apiRequest<{ message: string }>('/users/data', {
      method: 'DELETE',
    });
  },
};
