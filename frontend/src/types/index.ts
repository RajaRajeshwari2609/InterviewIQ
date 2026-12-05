export interface User {
  id: number;
  name: string;
  email: string;
  target_role?: string | null;
  theme_preference: 'light' | 'dark';
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ResumeProject {
  title: string;
  description: string;
  technologies: string[];
}

export interface ResumeExperience {
  role: string;
  organization: string;
  duration: string;
  highlights: string[];
}

export interface ResumeEducation {
  degree: string;
  institution: string;
  year: string;
  score?: string | null;
}

export interface ResumeRewriteSuggestion {
  original: string;
  improved: string;
  reason: string;
}

export interface ResumeAnalysisResult {
  contact_info: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    location?: string | null;
    links?: string[];
  };
  education: ResumeEducation[];
  technical_skills: string[];
  projects: ResumeProject[];
  work_experience: ResumeExperience[];
  internships: ResumeExperience[];
  certifications: string[];
  achievements: string[];
  quality_score: number;
  strengths: string[];
  missing_information: string[];
  weak_descriptions: string[];
  job_specific_skill_gaps: string[];
  improvement_recommendations: string[];
  rewrite_suggestions: ResumeRewriteSuggestion[];
}

export interface Resume {
  id: number;
  user_id: number;
  file_name: string;
  file_type: string;
  file_size: number;
  extracted_text: string;
  target_role?: string | null;
  quality_score?: number | null;
  analysis_result?: ResumeAnalysisResult | null;
  uploaded_at: string;
  analyzed_at?: string | null;
}

export type InterviewDifficulty = 'easy' | 'medium' | 'hard';
export type AnswerMode = 'text' | 'voice';
export type InterviewStatus = 'configured' | 'in_progress' | 'completed' | 'abandoned';

export interface InterviewCreatePayload {
  resume_id?: number | null;
  job_role: string;
  interview_type: string;
  difficulty: InterviewDifficulty;
  answer_mode: AnswerMode;
  duration_minutes: 10 | 20 | 30;
  context_type: 'general' | 'company' | 'job_description';
  company?: string | null;
  job_description?: string | null;
}

export interface QuestionItem {
  id: number;
  interview_id: number;
  question_text: string;
  question_type: string;
  topic?: string | null;
  difficulty_level?: string | null;
  question_order: number;
  is_follow_up: boolean;
  answered: boolean;
}

export interface RubricDimensions {
  technical_knowledge: number;
  answer_correctness: number;
  conceptual_understanding: number;
  problem_solving_ability: number;
  communication_clarity: number;
  relevance_to_question: number;
  resume_project_knowledge: number;
}

export interface QuestionEvaluationDetail {
  question_id: number;
  question_order: number;
  question_text: string;
  question_type: string;
  topic?: string | null;
  answer_text: string;
  input_mode: AnswerMode;
  score: number;
  dimensions: RubricDimensions;
  what_done_well: string[];
  what_was_missing: string[];
  suggested_improved_answer: string;
  evaluation_summary: string;
}

export interface Interview {
  id: number;
  user_id: number;
  resume_id?: number | null;
  job_role: string;
  company?: string | null;
  job_description?: string | null;
  interview_type: string;
  difficulty: InterviewDifficulty;
  answer_mode: AnswerMode;
  context_type: string;
  duration_minutes: number;
  max_questions: number;
  overall_score?: number | null;
  status: InterviewStatus;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  questions_answered?: number;
  total_questions?: number;
  current_question?: QuestionItem | null;
}

export interface InterviewResults {
  interview: Interview;
  overall_score: number;
  questions_count: number;
  questions_answered: number;
  actual_duration_seconds: number;
  performance_summary: string;
  dimension_averages: RubricDimensions;
  strengths: string[];
  weaknesses: string[];
  recommended_topics: string[];
  personalized_improvement_plan: string[];
  question_evaluations: QuestionEvaluationDetail[];
  disclaimer: string;
}

export interface AnalyticsOverview {
  total_interviews_completed: number;
  average_score: number | null;
  best_score: number | null;
  improvement_percentage: number | null;
  latest_resume_score: number | null;
  has_resume: boolean;
  recent_interviews: Interview[];
  score_trend: { date: string; score: number; role: string }[];
  skill_proficiency: { skill: string; score: number }[];
  recommended_topics: string[];
}

export interface PerformanceAnalytics {
  score_trend: { id: number; date: string; score: number; job_role: string; interview_type: string; difficulty: string }[];
  skill_performance: { skill: string; average_score: number; attempts: number }[];
  frequently_missed_topics: { topic: string; count: number }[];
  strongest_skills: { skill: string; average_score: number }[];
  weakest_skills: { skill: string; average_score: number }[];
  completion_history: Interview[];
}

export interface ImprovementRoadmapItem {
  id: number;
  user_id: number;
  interview_id: number;
  topic: string;
  current_proficiency: number;
  priority: 'high' | 'medium' | 'low';
  reason: string;
  suggested_activity: string;
  completion_status: boolean;
  completed_at?: string | null;
  created_at: string;
}
