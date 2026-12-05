from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Auth & User Schemas ----------

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=8)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    target_role: Optional[str] = Field(None, max_length=120)
    theme_preference: Optional[Literal["light", "dark"]] = None


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    target_role: Optional[str] = None
    theme_preference: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Resume AI & API Schemas ----------

class ResumeContactInfo(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    links: List[str] = Field(default_factory=list)


class ResumeEducation(BaseModel):
    degree: str
    institution: str
    year: str = ""
    score: Optional[str] = None


class ResumeProject(BaseModel):
    title: str
    description: str
    technologies: List[str] = Field(default_factory=list)


class ResumeExperience(BaseModel):
    role: str
    organization: str
    duration: str = ""
    highlights: List[str] = Field(default_factory=list)


class ResumeRewriteSuggestion(BaseModel):
    original: str
    improved: str
    reason: str


class ResumeExtractionAI(BaseModel):
    contact_info: ResumeContactInfo = Field(default_factory=ResumeContactInfo)
    education: List[ResumeEducation] = Field(default_factory=list)
    technical_skills: List[str] = Field(default_factory=list)
    projects: List[ResumeProject] = Field(default_factory=list)
    work_experience: List[ResumeExperience] = Field(default_factory=list)
    internships: List[ResumeExperience] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    achievements: List[str] = Field(default_factory=list)
    quality_score: int = Field(..., ge=0, le=100)
    strengths: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    weak_descriptions: List[str] = Field(default_factory=list)


class ResumeImprovementAI(BaseModel):
    job_specific_skill_gaps: List[str] = Field(default_factory=list)
    improvement_recommendations: List[str] = Field(default_factory=list)
    rewrite_suggestions: List[ResumeRewriteSuggestion] = Field(default_factory=list)


class ResumeAnalysisFull(ResumeExtractionAI, ResumeImprovementAI):
    pass


class ResumeAnalyzeRequest(BaseModel):
    target_role: Optional[str] = Field(None, max_length=120)


class ResumeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    file_name: str
    file_type: str
    file_size: int
    extracted_text: str
    target_role: Optional[str] = None
    quality_score: Optional[int] = None
    analysis_result: Optional[ResumeAnalysisFull] = None
    uploaded_at: datetime
    analyzed_at: Optional[datetime] = None


# ---------- Interview & AI Evaluation Schemas ----------

class InterviewCreateRequest(BaseModel):
    resume_id: Optional[int] = None
    job_role: str = Field(..., min_length=2, max_length=120)
    interview_type: str = Field(..., min_length=2, max_length=64)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    answer_mode: Literal["text", "voice"] = "text"
    duration_minutes: Literal[10, 20, 30] = 20
    context_type: Literal["general", "company", "job_description"] = "general"
    company: Optional[str] = Field(None, max_length=120)
    job_description: Optional[str] = Field(None, max_length=6000)


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    interview_id: int
    question_text: str
    question_type: str
    topic: Optional[str] = None
    difficulty_level: Optional[str] = None
    question_order: int
    is_follow_up: bool
    answered: bool = False


class InterviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    resume_id: Optional[int] = None
    job_role: str
    company: Optional[str] = None
    job_description: Optional[str] = None
    interview_type: str
    difficulty: str
    answer_mode: str
    context_type: str
    duration_minutes: int
    max_questions: int
    overall_score: Optional[float] = None
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    questions_answered: int = 0
    total_questions: int = 0
    current_question: Optional[QuestionOut] = None


class StartInterviewResponse(BaseModel):
    interview: InterviewOut
    question: QuestionOut


class SubmitAnswerRequest(BaseModel):
    question_id: int
    answer_text: str = Field(..., min_length=1, max_length=15000)
    input_mode: Literal["text", "voice"] = "text"


class SubmitAnswerResponse(BaseModel):
    saved: bool
    questions_answered: int
    max_questions: int
    should_complete: bool


class NextQuestionResponse(BaseModel):
    completed: bool
    question: Optional[QuestionOut] = None
    interview: InterviewOut


class GeneratedQuestionAI(BaseModel):
    question_text: str = Field(..., min_length=10)
    question_type: Literal["intro", "technical", "project", "behavioral", "follow_up", "hr", "coding"]
    topic: str = Field(..., min_length=2, max_length=120)
    difficulty_level: Literal["easy", "medium", "hard"]


class FollowUpDecisionAI(BaseModel):
    should_follow_up: bool
    reason: str
    follow_up_question: Optional[GeneratedQuestionAI] = None


class RubricDimensions(BaseModel):
    technical_knowledge: float = Field(..., ge=0, le=100)
    answer_correctness: float = Field(..., ge=0, le=100)
    conceptual_understanding: float = Field(..., ge=0, le=100)
    problem_solving_ability: float = Field(..., ge=0, le=100)
    communication_clarity: float = Field(..., ge=0, le=100)
    relevance_to_question: float = Field(..., ge=0, le=100)
    resume_project_knowledge: float = Field(..., ge=0, le=100)


class AnswerEvaluationAI(BaseModel):
    score: float = Field(..., ge=0, le=100)
    dimensions: RubricDimensions
    what_done_well: List[str] = Field(default_factory=list)
    what_was_missing: List[str] = Field(default_factory=list)
    suggested_improved_answer: str
    evaluation_summary: str


class InterviewSummaryAI(BaseModel):
    performance_summary: str
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    recommended_topics: List[str] = Field(default_factory=list)
    personalized_improvement_plan: List[str] = Field(default_factory=list)


class RoadmapItemAI(BaseModel):
    topic: str = Field(..., max_length=160)
    current_proficiency: float = Field(..., ge=0, le=100)
    priority: Literal["high", "medium", "low"]
    reason: str
    suggested_activity: str


class RoadmapGenerationAI(BaseModel):
    items: List[RoadmapItemAI] = Field(default_factory=list)


class QuestionEvaluationOut(BaseModel):
    question_id: int
    question_order: int
    question_text: str
    question_type: str
    topic: Optional[str] = None
    answer_text: str
    input_mode: str
    score: float
    dimensions: RubricDimensions
    what_done_well: List[str]
    what_was_missing: List[str]
    suggested_improved_answer: str
    evaluation_summary: str


class InterviewResultsOut(BaseModel):
    interview: InterviewOut
    overall_score: float
    questions_count: int
    questions_answered: int
    actual_duration_seconds: int
    performance_summary: str
    dimension_averages: RubricDimensions
    strengths: List[str]
    weaknesses: List[str]
    recommended_topics: List[str]
    personalized_improvement_plan: List[str]
    question_evaluations: List[QuestionEvaluationOut]
    disclaimer: str


# ---------- Analytics & Roadmap Schemas ----------

class ScoreTrendPoint(BaseModel):
    date: str
    score: float
    role: str


class SkillProficiencyPoint(BaseModel):
    skill: str
    score: float


class AnalyticsOverviewOut(BaseModel):
    total_interviews_completed: int
    average_score: Optional[float] = None
    best_score: Optional[float] = None
    improvement_percentage: Optional[float] = None
    latest_resume_score: Optional[int] = None
    has_resume: bool
    recent_interviews: List[InterviewOut]
    score_trend: List[ScoreTrendPoint]
    skill_proficiency: List[SkillProficiencyPoint]
    recommended_topics: List[str]


class DetailedTrendPoint(BaseModel):
    id: int
    date: str
    score: float
    job_role: str
    interview_type: str
    difficulty: str


class SkillPerfItem(BaseModel):
    skill: str
    average_score: float
    attempts: int


class MissedTopicItem(BaseModel):
    topic: str
    count: int


class PerformanceAnalyticsOut(BaseModel):
    score_trend: List[DetailedTrendPoint]
    skill_performance: List[SkillPerfItem]
    frequently_missed_topics: List[MissedTopicItem]
    strongest_skills: List[SkillPerfItem]
    weakest_skills: List[SkillPerfItem]
    completion_history: List[InterviewOut]


class ImprovementPlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    interview_id: int
    topic: str
    current_proficiency: float
    priority: str
    reason: str
    suggested_activity: str
    completion_status: bool
    completed_at: Optional[datetime] = None
    created_at: datetime


class ToggleRoadmapRequest(BaseModel):
    completion_status: bool
