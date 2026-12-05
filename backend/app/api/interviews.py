from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.ai.answer_evaluation_service import AnswerEvaluationService
from app.ai.followup_question_service import FollowUpQuestionService
from app.ai.learning_roadmap_service import LearningRoadmapService
from app.ai.question_generation_service import QuestionGenerationService
from app.core.database import get_db
from app.core.dependencies import get_current_user, get_owned_interview, get_owned_resume
from app.core.rate_limiter import enforce_ai_rate_limit
from app.models import Answer, ImprovementPlan, Interview, Question, User
from app.schemas.schemas import (
    AnswerEvaluationAI,
    InterviewCreateRequest,
    InterviewOut,
    InterviewResultsOut,
    NextQuestionResponse,
    QuestionEvaluationOut,
    QuestionOut,
    RubricDimensions,
    StartInterviewResponse,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
)

router = APIRouter(prefix="/api/interviews", tags=["Interviews"])

DISCLAIMER_TEXT = (
    "Note: AI-generated scores and feedback are structured preparation estimates based on your "
    "responses and do not guarantee real-world hiring outcomes."
)


def _question_to_out(q: Question) -> QuestionOut:
    return QuestionOut(
        id=q.id,
        interview_id=q.interview_id,
        question_text=q.question_text,
        question_type=q.question_type,
        topic=q.topic,
        difficulty_level=q.difficulty_level,
        question_order=q.question_order,
        is_follow_up=q.is_follow_up,
        answered=q.answer is not None,
    )


def _interview_to_out(interview: Interview) -> InterviewOut:
    questions = interview.questions or []
    answered_count = sum(1 for q in questions if q.answer is not None)
    current_q = next((q for q in questions if q.answer is None), None)
    return InterviewOut(
        id=interview.id,
        user_id=interview.user_id,
        resume_id=interview.resume_id,
        job_role=interview.job_role,
        company=interview.company,
        job_description=interview.job_description,
        interview_type=interview.interview_type,
        difficulty=interview.difficulty,
        answer_mode=interview.answer_mode,
        context_type=interview.context_type,
        duration_minutes=interview.duration_minutes,
        max_questions=interview.max_questions,
        overall_score=interview.overall_score if interview.status == "completed" else None,
        status=interview.status,
        started_at=interview.started_at,
        completed_at=interview.completed_at,
        created_at=interview.created_at,
        questions_answered=answered_count,
        total_questions=len(questions),
        current_question=_question_to_out(current_q) if current_q else None,
    )


def _build_history_summary(interview: Interview) -> list[dict]:
    items = []
    for q in interview.questions:
        items.append(
            {
                "order": q.question_order,
                "type": q.question_type,
                "topic": q.topic,
                "question": q.question_text,
                "answer": q.answer.answer_text if q.answer else None,
            }
        )
    return items


@router.post("", response_model=InterviewOut, status_code=status.HTTP_201_CREATED)
def create_interview(
    payload: InterviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.resume_id is not None:
        get_owned_resume(payload.resume_id, current_user, db)

    max_q_map = {10: 4, 20: 6, 30: 8}
    interview = Interview(
        user_id=current_user.id,
        resume_id=payload.resume_id,
        job_role=payload.job_role.strip(),
        company=payload.company.strip() if payload.company else None,
        job_description=payload.job_description.strip() if payload.job_description else None,
        interview_type=payload.interview_type.strip(),
        difficulty=payload.difficulty,
        answer_mode=payload.answer_mode,
        context_type=payload.context_type,
        duration_minutes=payload.duration_minutes,
        max_questions=max_q_map[payload.duration_minutes],
        status="configured",
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)
    return _interview_to_out(interview)


@router.get("", response_model=list[InterviewOut])
def list_interviews(
    status_filter: str | None = Query(None, alias="status"),
    job_role: str | None = Query(None),
    interview_type: str | None = Query(None),
    difficulty: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Interview).filter(Interview.user_id == current_user.id)
    if status_filter:
        query = query.filter(Interview.status == status_filter)
    if job_role:
        query = query.filter(Interview.job_role.ilike(f"%{job_role}%"))
    if interview_type:
        query = query.filter(Interview.interview_type == interview_type)
    if difficulty:
        query = query.filter(Interview.difficulty == difficulty)

    rows = query.order_by(Interview.created_at.desc()).all()
    return [_interview_to_out(r) for r in rows]


@router.get("/{interview_id}", response_model=InterviewOut)
def get_interview(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    return _interview_to_out(interview)


@router.post("/{interview_id}/start", response_model=StartInterviewResponse)
async def start_interview(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    if interview.status == "completed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Interview is already completed.")

    # Return active unanswered question if already started
    existing_unanswered = next((q for q in interview.questions if q.answer is None), None)
    if existing_unanswered:
        return StartInterviewResponse(
            interview=_interview_to_out(interview),
            question=_question_to_out(existing_unanswered),
        )

    enforce_ai_rate_limit(current_user.id)
    resume_text = interview.resume.extracted_text if interview.resume else None
    q_svc = QuestionGenerationService()
    generated = await q_svc.generate_question(
        job_role=interview.job_role,
        interview_type=interview.interview_type,
        difficulty=interview.difficulty,
        context_type=interview.context_type,
        company=interview.company,
        job_description=interview.job_description,
        resume_text=resume_text,
        history=[],
        question_number=1,
        max_questions=interview.max_questions,
    )

    question = Question(
        interview_id=interview.id,
        question_text=generated.question_text,
        question_type=generated.question_type,
        topic=generated.topic,
        difficulty_level=generated.difficulty_level,
        question_order=1,
        is_follow_up=False,
    )
    interview.status = "in_progress"
    if not interview.started_at:
        interview.started_at = datetime.now(timezone.utc)

    db.add(question)
    db.add(interview)
    db.commit()
    db.refresh(interview)
    db.refresh(question)

    return StartInterviewResponse(
        interview=_interview_to_out(interview),
        question=_question_to_out(question),
    )


@router.post("/{interview_id}/answer", response_model=SubmitAnswerResponse)
def submit_answer(
    interview_id: int,
    payload: SubmitAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    if interview.status != "in_progress":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Interview is not active.")

    question = (
        db.query(Question)
        .filter(Question.id == payload.question_id, Question.interview_id == interview.id)
        .first()
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    if question.answer is not None:
        answered_count = sum(1 for q in interview.questions if q.answer is not None)
        return SubmitAnswerResponse(
            saved=True,
            questions_answered=answered_count,
            max_questions=interview.max_questions,
            should_complete=answered_count >= interview.max_questions,
        )

    answer = Answer(
        question_id=question.id,
        answer_text=payload.answer_text.strip(),
        input_mode=payload.input_mode,
    )
    db.add(answer)
    db.commit()
    db.refresh(interview)

    answered_count = sum(1 for q in interview.questions if q.answer is not None)
    return SubmitAnswerResponse(
        saved=True,
        questions_answered=answered_count,
        max_questions=interview.max_questions,
        should_complete=answered_count >= interview.max_questions,
    )


@router.post("/{interview_id}/next-question", response_model=NextQuestionResponse)
async def next_question(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    if interview.status == "completed":
        return NextQuestionResponse(completed=True, question=None, interview=_interview_to_out(interview))

    existing_unanswered = next((q for q in interview.questions if q.answer is None), None)
    if existing_unanswered:
        return NextQuestionResponse(
            completed=False,
            question=_question_to_out(existing_unanswered),
            interview=_interview_to_out(interview),
        )

    answered_questions = [q for q in interview.questions if q.answer is not None]
    if len(answered_questions) >= interview.max_questions:
        return NextQuestionResponse(completed=True, question=None, interview=_interview_to_out(interview))

    enforce_ai_rate_limit(current_user.id)
    next_order = len(interview.questions) + 1
    history = _build_history_summary(interview)
    last_q = answered_questions[-1] if answered_questions else None

    generated = None
    is_follow_up = False
    parent_id = None

    if last_q and last_q.answer and len(answered_questions) < interview.max_questions:
        followup_svc = FollowUpQuestionService()
        decision = await followup_svc.decide_follow_up(
            job_role=interview.job_role,
            interview_type=interview.interview_type,
            difficulty=interview.difficulty,
            last_question=last_q.question_text,
            last_topic=last_q.topic or "General",
            last_answer=last_q.answer.answer_text,
            was_already_follow_up=last_q.is_follow_up,
            history=history,
        )
        if decision.should_follow_up and decision.follow_up_question:
            generated = decision.follow_up_question
            is_follow_up = True
            parent_id = last_q.id

    if generated is None:
        resume_text = interview.resume.extracted_text if interview.resume else None
        q_svc = QuestionGenerationService()
        generated = await q_svc.generate_question(
            job_role=interview.job_role,
            interview_type=interview.interview_type,
            difficulty=interview.difficulty,
            context_type=interview.context_type,
            company=interview.company,
            job_description=interview.job_description,
            resume_text=resume_text,
            history=history,
            question_number=next_order,
            max_questions=interview.max_questions,
        )

    new_q = Question(
        interview_id=interview.id,
        question_text=generated.question_text,
        question_type=generated.question_type,
        topic=generated.topic,
        difficulty_level=generated.difficulty_level,
        question_order=next_order,
        is_follow_up=is_follow_up,
        parent_question_id=parent_id,
    )
    db.add(new_q)
    db.commit()
    db.refresh(interview)
    db.refresh(new_q)

    return NextQuestionResponse(
        completed=False,
        question=_question_to_out(new_q),
        interview=_interview_to_out(interview),
    )


def _build_results_payload(interview: Interview) -> InterviewResultsOut:
    answered_qs = [q for q in interview.questions if q.answer is not None and q.answer.evaluation_result]
    eval_outs: list[QuestionEvaluationOut] = []

    dim_totals = {
        "technical_knowledge": 0.0,
        "answer_correctness": 0.0,
        "conceptual_understanding": 0.0,
        "problem_solving_ability": 0.0,
        "communication_clarity": 0.0,
        "relevance_to_question": 0.0,
        "resume_project_knowledge": 0.0,
    }

    for q in answered_qs:
        ev = AnswerEvaluationAI.model_validate(q.answer.evaluation_result)
        for key in dim_totals:
            dim_totals[key] += getattr(ev.dimensions, key)
        eval_outs.append(
            QuestionEvaluationOut(
                question_id=q.id,
                question_order=q.question_order,
                question_text=q.question_text,
                question_type=q.question_type,
                topic=q.topic,
                answer_text=q.answer.answer_text,
                input_mode=q.answer.input_mode,
                score=ev.score,
                dimensions=ev.dimensions,
                what_done_well=ev.what_done_well,
                what_was_missing=ev.what_was_missing,
                suggested_improved_answer=ev.suggested_improved_answer,
                evaluation_summary=ev.evaluation_summary,
            )
        )

    count = max(1, len(answered_qs))
    dim_averages = RubricDimensions(**{k: round(v / count, 1) for k, v in dim_totals.items()})
    summary = interview.rubric_summary or {}

    actual_seconds = 0
    if interview.started_at and interview.completed_at:
        s = interview.started_at if interview.started_at.tzinfo else interview.started_at.replace(tzinfo=timezone.utc)
        c = interview.completed_at if interview.completed_at.tzinfo else interview.completed_at.replace(tzinfo=timezone.utc)
        actual_seconds = max(0, int((c - s).total_seconds()))

    return InterviewResultsOut(
        interview=_interview_to_out(interview),
        overall_score=round(interview.overall_score or 0.0, 1),
        questions_count=len(interview.questions),
        questions_answered=len(answered_qs),
        actual_duration_seconds=actual_seconds,
        performance_summary=summary.get("performance_summary", "Interview completed."),
        dimension_averages=dim_averages,
        strengths=summary.get("strengths", []),
        weaknesses=summary.get("weaknesses", []),
        recommended_topics=summary.get("recommended_topics", []),
        personalized_improvement_plan=summary.get("personalized_improvement_plan", []),
        question_evaluations=eval_outs,
        disclaimer=DISCLAIMER_TEXT,
    )


@router.post("/{interview_id}/complete", response_model=InterviewResultsOut)
async def complete_interview(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    if interview.status == "completed":
        return _build_results_payload(interview)

    answered_qs = [q for q in interview.questions if q.answer is not None]
    if not answered_qs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please answer at least one question before completing the interview.",
        )

    enforce_ai_rate_limit(current_user.id)
    eval_svc = AnswerEvaluationService()
    roadmap_svc = LearningRoadmapService()
    resume_text = interview.resume.extracted_text if interview.resume else None

    qa_payloads = []
    scores = []
    topic_scores = []

    for q in answered_qs:
        if q.answer.evaluation_result is None:
            evaluation = await eval_svc.evaluate_answer(
                job_role=interview.job_role,
                interview_type=interview.interview_type,
                difficulty=interview.difficulty,
                question_text=q.question_text,
                question_type=q.question_type,
                topic=q.topic,
                answer_text=q.answer.answer_text,
                resume_text=resume_text,
            )
            q.answer.evaluation_result = evaluation.model_dump()
            q.answer.score = evaluation.score
            db.add(q.answer)
            db.commit()
        else:
            evaluation = AnswerEvaluationAI.model_validate(q.answer.evaluation_result)

        scores.append(evaluation.score)
        topic_scores.append({"topic": q.topic or "General", "score": evaluation.score})
        qa_payloads.append(
            {
                "question": q.question_text,
                "topic": q.topic,
                "score": evaluation.score,
                "what_done_well": evaluation.what_done_well,
                "what_was_missing": evaluation.what_was_missing,
            }
        )

    overall_score = round(sum(scores) / len(scores), 1)
    summary = await eval_svc.summarize_interview(
        job_role=interview.job_role,
        interview_type=interview.interview_type,
        difficulty=interview.difficulty,
        overall_score=overall_score,
        qa_evaluations=qa_payloads,
    )

    interview.overall_score = overall_score
    interview.rubric_summary = summary.model_dump()
    interview.status = "completed"
    interview.completed_at = datetime.now(timezone.utc)
    db.add(interview)
    db.commit()

    # Generate personalized learning roadmap items
    roadmap_ai = await roadmap_svc.generate_roadmap(
        job_role=interview.job_role,
        weaknesses=summary.weaknesses,
        recommended_topics=summary.recommended_topics,
        topic_scores=topic_scores,
    )
    for item in roadmap_ai.items:
        db.add(
            ImprovementPlan(
                user_id=current_user.id,
                interview_id=interview.id,
                topic=item.topic,
                current_proficiency=item.current_proficiency,
                priority=item.priority,
                reason=item.reason,
                suggested_activity=item.suggested_activity,
                completion_status=False,
            )
        )
    db.commit()
    db.refresh(interview)
    return _build_results_payload(interview)


@router.get("/{interview_id}/results", response_model=InterviewResultsOut)
def get_interview_results(
    interview_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(interview_id, current_user, db)
    if interview.status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Results are only available after completing the interview.",
        )
    return _build_results_payload(interview)
