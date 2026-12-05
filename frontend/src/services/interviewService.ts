import { apiRequest } from './apiClient';
import {
  Interview,
  InterviewCreatePayload,
  InterviewResults,
  QuestionItem,
} from '../types';

export const interviewService = {
  create(payload: InterviewCreatePayload) {
    return apiRequest<Interview>('/interviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  list(params?: {
    job_role?: string;
    interview_type?: string;
    difficulty?: string;
    status?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.job_role) query.set('job_role', params.job_role);
    if (params?.interview_type) query.set('interview_type', params.interview_type);
    if (params?.difficulty) query.set('difficulty', params.difficulty);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    return apiRequest<Interview[]>(`/interviews${qs ? `?${qs}` : ''}`);
  },

  get(id: number) {
    return apiRequest<Interview>(`/interviews/${id}`);
  },

  start(id: number) {
    return apiRequest<{ interview: Interview; question: QuestionItem }>(`/interviews/${id}/start`, {
      method: 'POST',
      timeoutMs: 60000,
    });
  },

  submitAnswer(
    id: number,
    payload: { question_id: number; answer_text: string; input_mode: 'text' | 'voice' }
  ) {
    return apiRequest<{
      saved: boolean;
      questions_answered: number;
      max_questions: number;
      should_complete: boolean;
    }>(`/interviews/${id}/answer`, {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 60000,
    });
  },

  nextQuestion(id: number) {
    return apiRequest<{
      completed: boolean;
      question: QuestionItem | null;
      interview: Interview;
    }>(`/interviews/${id}/next-question`, {
      method: 'POST',
      timeoutMs: 60000,
    });
  },

  complete(id: number) {
    return apiRequest<InterviewResults>(`/interviews/${id}/complete`, {
      method: 'POST',
      timeoutMs: 90000,
    });
  },

  results(id: number) {
    return apiRequest<InterviewResults>(`/interviews/${id}/results`);
  },
};
