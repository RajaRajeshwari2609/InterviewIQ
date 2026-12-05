from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.interviews import _interview_to_out
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import ImprovementPlan, Interview, Resume, User
from app.schemas.schemas import (
    AnalyticsOverviewOut,
    DetailedTrendPoint,
    MissedTopicItem,
    PerformanceAnalyticsOut,
    ScoreTrendPoint,
    SkillPerfItem,
    SkillProficiencyPoint,
)

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverviewOut)
def get_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    all_interviews = (
        db.query(Interview)
        .filter(Interview.user_id == current_user.id)
        .order_by(Interview.created_at.desc())
        .all()
    )
    completed = [i for i in all_interviews if i.status == "completed" and i.overall_score is not None]
    completed_chrono = list(reversed(completed))

    total_completed = len(completed)
    avg_score = round(sum(i.overall_score for i in completed) / total_completed, 1) if total_completed else None
    best_score = round(max(i.overall_score for i in completed), 1) if total_completed else None

    improvement_pct = None
    if len(completed_chrono) >= 2:
        first_score = completed_chrono[0].overall_score or 0.0
        latest_score = completed_chrono[-1].overall_score or 0.0
        if first_score > 0:
            improvement_pct = round(((latest_score - first_score) / first_score) * 100.0, 1)
        else:
            improvement_pct = round(latest_score - first_score, 1)

    resumes = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.uploaded_at.desc())
        .all()
    )
    has_resume = len(resumes) > 0
    latest_resume_score = next((r.quality_score for r in resumes if r.quality_score is not None), None)

    score_trend = [
        ScoreTrendPoint(
            date=(i.completed_at or i.created_at).strftime("%b %d"),
            score=round(i.overall_score or 0.0, 1),
            role=i.job_role,
        )
        for i in completed_chrono[-10:]
    ]

    topic_buckets: dict[str, list[float]] = defaultdict(list)
    for iv in completed:
        for q in iv.questions:
            if q.answer and q.answer.score is not None:
                topic_buckets[q.topic or "General"].append(q.answer.score)

    skill_proficiency = [
        SkillProficiencyPoint(skill=topic, score=round(sum(vals) / len(vals), 1))
        for topic, vals in list(topic_buckets.items())[:8]
    ]

    roadmap_topics = (
        db.query(ImprovementPlan)
        .filter(ImprovementPlan.user_id == current_user.id, ImprovementPlan.completion_status.is_(False))
        .order_by(ImprovementPlan.created_at.desc())
        .limit(5)
        .all()
    )

    return AnalyticsOverviewOut(
        total_interviews_completed=total_completed,
        average_score=avg_score,
        best_score=best_score,
        improvement_percentage=improvement_pct,
        latest_resume_score=latest_resume_score,
        has_resume=has_resume,
        recent_interviews=[_interview_to_out(i) for i in all_interviews[:5]],
        score_trend=score_trend,
        skill_proficiency=skill_proficiency,
        recommended_topics=[r.topic for r in roadmap_topics],
    )


@router.get("/performance", response_model=PerformanceAnalyticsOut)
def get_performance(
    date_from: str | None = Query(None),
    date_to: str | None = Query(None),
    job_role: str | None = Query(None),
    interview_type: str | None = Query(None),
    difficulty: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Interview).filter(
        Interview.user_id == current_user.id,
        Interview.status == "completed",
    )

    if job_role:
        query = query.filter(Interview.job_role.ilike(f"%{job_role}%"))
    if interview_type:
        query = query.filter(Interview.interview_type == interview_type)
    if difficulty:
        query = query.filter(Interview.difficulty == difficulty)
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from).replace(tzinfo=timezone.utc)
            query = query.filter(Interview.created_at >= dt_from)
        except ValueError:
            pass
    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to).replace(hour=23, minute=59, second=59, tzinfo=timezone.utc)
            query = query.filter(Interview.created_at <= dt_to)
        except ValueError:
            pass

    interviews = query.order_by(Interview.created_at.asc()).all()

    score_trend = [
        DetailedTrendPoint(
            id=i.id,
            date=(i.completed_at or i.created_at).strftime("%Y-%m-%d"),
            score=round(i.overall_score or 0.0, 1),
            job_role=i.job_role,
            interview_type=i.interview_type,
            difficulty=i.difficulty,
        )
        for i in interviews
    ]

    topic_buckets: dict[str, list[float]] = defaultdict(list)
    missed_counts: dict[str, int] = defaultdict(int)

    for iv in interviews:
        for q in iv.questions:
            if q.answer and q.answer.score is not None:
                topic = q.topic or "General"
                topic_buckets[topic].append(q.answer.score)
                if q.answer.score < 65:
                    missed_counts[topic] += 1

    skill_perf = [
        SkillPerfItem(
            skill=topic,
            average_score=round(sum(vals) / len(vals), 1),
            attempts=len(vals),
        )
        for topic, vals in topic_buckets.items()
    ]
    sorted_desc = sorted(skill_perf, key=lambda x: x.average_score, reverse=True)
    sorted_asc = sorted(skill_perf, key=lambda x: x.average_score)

    missed_items = [
        MissedTopicItem(topic=t, count=c)
        for t, c in sorted(missed_counts.items(), key=lambda x: x[1], reverse=True)
    ]

    return PerformanceAnalyticsOut(
        score_trend=score_trend,
        skill_performance=skill_perf,
        frequently_missed_topics=missed_items[:6],
        strongest_skills=sorted_desc[:4],
        weakest_skills=sorted_asc[:4],
        completion_history=[_interview_to_out(i) for i in reversed(interviews)],
    )
