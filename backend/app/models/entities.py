from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


LongTextType = Text().with_variant(LONGTEXT, "mysql")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    target_role = Column(String(120), nullable=True)
    theme_preference = Column(String(16), nullable=False, default="light")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    interviews = relationship("Interview", back_populates="user", cascade="all, delete-orphan")
    improvement_plans = relationship(
        "ImprovementPlan", back_populates="user", cascade="all, delete-orphan"
    )
    reset_tokens = relationship(
        "PasswordResetToken", back_populates="user", cascade="all, delete-orphan"
    )


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    token_hash = Column(String(64), nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="reset_tokens")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(16), nullable=False)
    file_size = Column(Integer, nullable=False)
    extracted_text = Column(LongTextType, nullable=False)
    target_role = Column(String(120), nullable=True)
    quality_score = Column(Integer, nullable=True)
    analysis_result = Column(JSON, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    analyzed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="resumes")
    interviews = relationship("Interview", back_populates="resume")


class Interview(Base):
    __tablename__ = "interviews"
    __table_args__ = (
        Index("ix_interviews_user_status_created", "user_id", "status", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True)
    job_role = Column(String(120), nullable=False)
    company = Column(String(120), nullable=True)
    job_description = Column(Text, nullable=True)
    interview_type = Column(String(64), nullable=False)
    difficulty = Column(String(16), nullable=False)
    answer_mode = Column(String(16), nullable=False, default="text")
    context_type = Column(String(32), nullable=False, default="general")
    duration_minutes = Column(Integer, nullable=False, default=20)
    max_questions = Column(Integer, nullable=False, default=6)
    overall_score = Column(Float, nullable=True)
    rubric_summary = Column(JSON, nullable=True)
    status = Column(String(24), nullable=False, default="configured", index=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="interviews")
    resume = relationship("Resume", back_populates="interviews")
    questions = relationship(
        "Question",
        back_populates="interview",
        cascade="all, delete-orphan",
        order_by="Question.question_order",
    )
    improvement_plans = relationship(
        "ImprovementPlan", back_populates="interview", cascade="all, delete-orphan"
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(
        Integer, ForeignKey("interviews.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_text = Column(Text, nullable=False)
    question_type = Column(String(32), nullable=False)
    topic = Column(String(120), nullable=True)
    difficulty_level = Column(String(16), nullable=True)
    question_order = Column(Integer, nullable=False)
    is_follow_up = Column(Boolean, nullable=False, default=False)
    parent_question_id = Column(Integer, ForeignKey("questions.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    interview = relationship("Interview", back_populates="questions")
    answer = relationship("Answer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(
        Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    answer_text = Column(LongTextType, nullable=False)
    input_mode = Column(String(16), nullable=False, default="text")
    evaluation_result = Column(JSON, nullable=True)
    score = Column(Float, nullable=True)
    submitted_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    question = relationship("Question", back_populates="answer")


class ImprovementPlan(Base):
    __tablename__ = "improvement_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    interview_id = Column(
        Integer, ForeignKey("interviews.id", ondelete="CASCADE"), nullable=False, index=True
    )
    topic = Column(String(160), nullable=False)
    current_proficiency = Column(Float, nullable=False, default=0.0)
    priority = Column(String(16), nullable=False, default="medium")
    reason = Column(Text, nullable=False)
    suggested_activity = Column(Text, nullable=False)
    completion_status = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="improvement_plans")
    interview = relationship("Interview", back_populates="improvement_plans")
