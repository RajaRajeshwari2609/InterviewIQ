import { apiRequest } from './apiClient';
import {
  AnalyticsOverview,
  ImprovementRoadmapItem,
  PerformanceAnalytics,
} from '../types';

export const analyticsService = {
  overview() {
    return apiRequest<AnalyticsOverview>('/analytics/overview');
  },

  performance(filters?: {
    date_from?: string;
    date_to?: string;
    job_role?: string;
    interview_type?: string;
    difficulty?: string;
  }) {
    const query = new URLSearchParams();
    if (filters?.date_from) query.set('date_from', filters.date_from);
    if (filters?.date_to) query.set('date_to', filters.date_to);
    if (filters?.job_role) query.set('job_role', filters.job_role);
    if (filters?.interview_type) query.set('interview_type', filters.interview_type);
    if (filters?.difficulty) query.set('difficulty', filters.difficulty);
    const qs = query.toString();
    return apiRequest<PerformanceAnalytics>(`/analytics/performance${qs ? `?${qs}` : ''}`);
  },

  roadmap() {
    return apiRequest<ImprovementRoadmapItem[]>('/improvement/roadmap');
  },

  toggleRoadmapItem(id: number, completionStatus: boolean) {
    return apiRequest<ImprovementRoadmapItem>(`/improvement/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ completion_status: completionStatus }),
    });
  },
};
